/**
 * Comparacao com a vaga, sem IA: extrai os termos mais relevantes da descricao (palavras e
 * expressoes de 2 a 3 palavras) e verifica quais aparecem no curriculo.
 */

export interface JobTerm {
  /** Como aparece na vaga (primeira ocorrencia). */
  label: string;
  /** Forma normalizada usada na busca. */
  key: string;
  weight: number;
  found: boolean;
}

export interface JobMatchResult {
  score: number;
  terms: JobTerm[];
}

const MAX_TERMS = 30;

const stopwords = new Set(
  `a o as os um uma uns umas de da do das dos em na no nas nos por pela pelo pelas pelos para pra com sem sob sobre entre ate
  e ou mas que se como quando onde qual quais quem cujo seu sua seus suas nosso nossa nossos nossas voce voces ele ela eles elas
  isso isto esse essa esses essas este esta estes estas aquele aquela ao aos à às mais menos muito muita muitos muitas ja nao sim
  ser estar ter haver sera sao esta estao tem temos ha foi era sendo sido possui possuir fazer faz feito pode podem deve devem
  the and or of to in on for with without by from at as is are be been being an a this that these those it its our your their
  we you they will would can could should must may might has have had do does did not no yes into over under about than then
  vaga vagas empresa empresas oportunidade oportunidades cargo cargos candidato candidata candidatos pessoa pessoas profissional profissionais
  requisito requisitos desejavel desejaveis diferencial diferenciais obrigatorio obrigatorios necessario necessaria atividade atividades
  responsabilidade responsabilidades beneficio beneficios salario remuneracao contratacao clt pj modelo regime local
  experiencia experiencias conhecimento conhecimentos habilidade habilidades competencia competencias capacidade
  trabalho trabalhar atuar atuacao atuando time times equipe equipes area areas ano anos mes meses dia dias
  bom boa bons boas forte fortes solido solida otimo otima excelente grande grandes novo nova novos novas
  buscamos procuramos queremos oferecemos estamos sera serao venha junte faca parte parte nosso nossa
  job role team company work working years year experience knowledge skills skill ability strong good great plus nice
  requirements required preferred responsibilities benefits looking join you we us candidate position
  etc tambem alem bem forma tipo tipos todo toda todos todas cada outro outra outros outras mesmo mesma
  vivencia dominio familiaridade nocao nocoes pleno plena junior senior estagio estagiario
  desenvolver manter fazer conhecer aprender escrever resolver atender entender promover oferecer`
    .split(/\s+/)
    .filter(Boolean)
);

/** Conectivos permitidos no meio de uma expressao ("gestao de projetos"). */
const joiners = new Set(["de", "da", "do", "das", "dos", "of"]);

const stripAccents = (value: string): string => value.normalize("NFD").replace(/[̀-ͯ]/g, "");

interface Token {
  raw: string;
  key: string;
  /** Comeca frase/linha/topico: maiuscula inicial ai nao indica nome proprio. */
  sentenceStart: boolean;
  /** Ligada a anterior so por espaco (sem pontuacao no meio): pode formar expressao. */
  joinedToPrevious: boolean;
}

/** Mantem simbolos usados em tecnologias: c#, c++, node.js, .net, ci/cd. */
const tokenize = (text: string): Token[] => {
  const tokens: Token[] = [];
  let lastEnd = 0;

  for (const match of text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}+#.\-/]*/gu)) {
    const raw = match[0].replace(/[.\-/]+$/, "");
    const separator = text.slice(lastEnd, match.index);
    tokens.push({
      raw,
      key: stripAccents(raw).toLowerCase(),
      // ":" abre uma lista ("Diferenciais: Spark, Docker"), nao uma frase.
      sentenceStart: tokens.length === 0 || /[\n.;!?•]/.test(separator) || /(^|\s)[-–*]\s*$/.test(separator),
      joinedToPrevious: tokens.length > 0 && /^[ \t]+$/.test(separator)
    });
    lastEnd = (match.index ?? 0) + match[0].length;
  }

  return tokens;
};

const isContentWord = (key: string) => key.length >= 2 && !stopwords.has(key) && !/^\d+$/.test(key);

/** Nome proprio/tecnologia: simbolo, digito, sigla, maiuscula interna ou maiuscula fora do inicio da frase. */
const isTermLike = (token: Token) =>
  /[+#\d]|\w[./]\w/.test(token.raw) ||
  /^[A-Z]{2,}/.test(token.raw) ||
  /[A-Z]/.test(token.raw.slice(1)) ||
  (/^\p{Lu}/u.test(token.raw) && !token.sentenceStart);

/** Infinitivos e gerundios em portugues ("construir", "atuando") nao sao termos da vaga. */
const isVerbLike = (token: Token) => !isTermLike(token) && token.key.length >= 5 && /(ar|ir|ndo)$/.test(token.key);

/** Normaliza para comparacao tolerante a plural e acentos. */
export const normalizeForMatch = (text: string): string =>
  ` ${tokenize(text)
    .map(({ key }) => (key.length > 4 ? key.replace(/(oes|aes|ais|eis|s)$/u, "").replace(/ora$/u, "or").replace(/eir[ao]$/u, "eir") : key))
    .join(" ")} `;

/** Agrupa variacoes de plural/genero ("desenvolvedor", "desenvolvedora", "APIs"). */
const groupKey = (key: string): string => normalizeForMatch(key).trim();

export const extractJobTerms = (description: string): Array<Omit<JobTerm, "found">> => {
  const tokens = tokenize(description);
  const candidates = new Map<string, { label: string; count: number; bonus: number; words: number }>();

  const bump = (key: string, label: string, words: number, bonus: number) => {
    const entry = candidates.get(key) ?? { label, count: 0, bonus: 0, words };
    entry.count += 1;
    entry.bonus = Math.max(entry.bonus, bonus);
    candidates.set(key, entry);
  };

  const usable = (token: Token | undefined): token is Token => Boolean(token && isContentWord(token.key) && !isVerbLike(token));

  tokens.forEach((token, index) => {
    if (!usable(token)) {
      return;
    }

    const termLike = isTermLike(token);
    if (token.key.length >= 4 || termLike) {
      bump(groupKey(token.key), token.raw, 1, termLike ? 1.5 : 0);
    }

    // Expressoes: palavra + palavra, ou palavra + conectivo + palavra, sem pontuacao no meio.
    const next = tokens[index + 1];
    if (usable(next) && next.joinedToPrevious) {
      const bothTerms = termLike && isTermLike(next);
      bump(groupKey(`${token.key} ${next.key}`), `${token.raw} ${next.raw}`, 2, bothTerms ? 1 : 0);
    }
    const third = tokens[index + 2];
    if (next && joiners.has(next.key) && next.joinedToPrevious && usable(third) && third.joinedToPrevious) {
      bump(groupKey(`${token.key} ${next.key} ${third.key}`), `${token.raw} ${next.raw} ${third.raw}`, 3, 0);
    }
  });

  const scored = Array.from(candidates.entries())
    .map(([key, entry]) => ({
      key,
      label: entry.label,
      words: entry.words,
      count: entry.count,
      // Expressoes contam se repetem, se juntam dois termos tecnicos ("GitHub Actions") ou se usam
      // conectivo ("gestao de projetos").
      weight:
        entry.words === 1
          ? entry.count + entry.bonus
          : entry.count >= 2 || entry.bonus > 0 || entry.words === 3
            ? entry.count * 1.4 + entry.bonus
            : 0
    }))
    .filter((term) => term.weight > 0 && (term.words > 1 || term.count >= 2 || term.weight >= 2.5 || term.key.length >= 6));

  scored.sort((a, b) => b.weight - a.weight || b.words - a.words);

  // Palavras que so aparecem dentro de expressoes ("Full" em "Full Stack") nao entram sozinhas.
  const phrases = scored.filter((term) => term.words > 1);
  const chosen = scored
    .filter((term) => {
      if (term.words > 1) {
        return true;
      }
      const insidePhrases = phrases
        .filter((phrase) => ` ${phrase.key} `.includes(` ${term.key} `))
        .reduce((sum, phrase) => sum + phrase.count, 0);
      return term.count - insidePhrases > 0;
    })
    .slice(0, MAX_TERMS);

  return chosen.map(({ key, label, weight }) => ({ key, label, weight: Math.round(weight * 10) / 10 }));
};

export const matchJob = (description: string, resumeText: string): JobMatchResult => {
  const haystack = normalizeForMatch(resumeText);
  const terms = extractJobTerms(description).map((term) => ({
    ...term,
    found: haystack.includes(normalizeForMatch(term.label))
  }));

  const total = terms.reduce((sum, term) => sum + term.weight, 0);
  const matched = terms.filter((term) => term.found).reduce((sum, term) => sum + term.weight, 0);
  return { score: total ? Math.round((matched / total) * 100) : 0, terms };
};
