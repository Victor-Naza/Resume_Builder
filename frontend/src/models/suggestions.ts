/**
 * Sugestoes prontas para o curriculo (textos proprios do projeto).
 * Linguagem neutra de genero quando possivel ("Facilidade para...", "Perfil..."); quando nao da, "(a)".
 * Trechos entre colchetes, como [curso], sao para o usuario completar (a checagem ATS avisa se sobrar).
 */

export interface SuggestionGroup {
  id: string;
  label: string;
  items: string[];
}

/** Atributos curtos ("bom em...", "facilidade com..."): servem como habilidade ou no resumo. */
export const qualityGroup: SuggestionGroup = {
  id: "qualidades",
  label: "Qualidades",
  items: [
    "Facilidade para trabalhar em equipe",
    "Aprendizado rápido",
    "Boa comunicação com clientes e colegas",
    "Pontualidade e assiduidade",
    "Organização e atenção aos detalhes",
    "Proatividade para resolver problemas",
    "Responsabilidade com prazos",
    "Calma para lidar com pressão",
    "Flexibilidade para mudanças",
    "Facilidade com tecnologia",
    "Cordialidade no atendimento",
    "Iniciativa para propor melhorias",
    "Comprometimento com resultados",
    "Escuta ativa",
    "Ética e discrição com informações",
    "Disposição para aprender coisas novas",
    "Bom relacionamento interpessoal",
    "Foco na solução, não no problema",
    "Capacidade de priorizar tarefas",
    "Criatividade para encontrar alternativas"
  ]
};

export const skillGroups: SuggestionGroup[] = [
  {
    id: "comportamentais",
    label: "Comportamentais",
    items: [
      "Comunicação",
      "Trabalho em equipe",
      "Adaptabilidade",
      "Inteligência emocional",
      "Empatia",
      "Resolução de problemas",
      "Pensamento crítico",
      "Criatividade",
      "Gestão do tempo",
      "Organização",
      "Proatividade",
      "Liderança",
      "Negociação",
      "Tomada de decisão",
      "Aprendizado contínuo",
      "Resiliência",
      "Colaboração",
      "Atenção aos detalhes"
    ]
  },
  {
    id: "atendimento",
    label: "Atendimento",
    items: [
      "Atendimento presencial",
      "Atendimento por telefone",
      "Atendimento por WhatsApp e chat",
      "Resolução de reclamações",
      "Pós-venda",
      "Recepção de clientes",
      "Agendamento",
      "Operação de caixa",
      "Fechamento de caixa",
      "Fidelização de clientes",
      "Abertura e acompanhamento de chamados"
    ]
  },
  {
    id: "vendas",
    label: "Vendas e comercial",
    items: [
      "Prospecção de clientes",
      "Técnicas de venda",
      "Negociação comercial",
      "Metas de vendas",
      "Gestão de carteira de clientes",
      "Vendas consultivas",
      "Vendas por telefone",
      "Elaboração de propostas",
      "CRM",
      "Exposição e reposição de produtos",
      "Visual merchandising"
    ]
  },
  {
    id: "administrativo",
    label: "Administrativo e financeiro",
    items: [
      "Rotinas administrativas",
      "Contas a pagar e a receber",
      "Emissão de notas fiscais",
      "Conciliação bancária",
      "Faturamento",
      "Controle de estoque",
      "Arquivo e organização de documentos",
      "Departamento pessoal",
      "Folha de pagamento",
      "Compras e cotações",
      "Fluxo de caixa",
      "ERP (ex.: SAP, TOTVS)"
    ]
  },
  {
    id: "escritorio",
    label: "Ferramentas de escritório",
    items: [
      "Pacote Office",
      "Excel avançado",
      "Excel (tabelas dinâmicas e PROCV)",
      "Word",
      "PowerPoint",
      "Google Planilhas",
      "Google Docs",
      "Digitação rápida",
      "E-mail corporativo",
      "Power BI"
    ]
  },
  {
    id: "tecnologia",
    label: "Tecnologia e dados",
    items: [
      "JavaScript",
      "TypeScript",
      "React",
      "Node.js",
      "Python",
      "Java",
      "SQL",
      "Git",
      "APIs REST",
      "Testes automatizados",
      "Cloud (AWS, Azure ou GCP)",
      "Docker",
      "Análise de dados",
      "Suporte técnico",
      "Redes de computadores",
      "Metodologias ágeis (Scrum, Kanban)"
    ]
  },
  {
    id: "saude",
    label: "Saúde",
    items: [
      "Atendimento humanizado",
      "Sinais vitais",
      "Administração de medicamentos",
      "Curativos",
      "Biossegurança",
      "Prontuário eletrônico",
      "Triagem",
      "Primeiros socorros",
      "Cuidados com idosos",
      "Esterilização de materiais"
    ]
  },
  {
    id: "educacao",
    label: "Educação",
    items: [
      "Planejamento de aulas",
      "Didática",
      "Alfabetização",
      "Educação inclusiva",
      "Gestão de sala de aula",
      "Avaliação de aprendizagem",
      "Recreação infantil",
      "Ferramentas de ensino on-line",
      "Elaboração de material didático"
    ]
  },
  {
    id: "logistica",
    label: "Logística e operações",
    items: [
      "Recebimento e conferência de mercadorias",
      "Separação de pedidos",
      "Expedição",
      "Inventário",
      "Operação de empilhadeira",
      "Roteirização de entregas",
      "Controle de estoque",
      "Normas de segurança do trabalho",
      "WMS",
      "Carteira de habilitação (CNH)"
    ]
  },
  {
    id: "marketing",
    label: "Marketing e comunicação",
    items: [
      "Redes sociais",
      "Criação de conteúdo",
      "Copywriting",
      "SEO",
      "Tráfego pago (Google e Meta Ads)",
      "Canva",
      "Edição de vídeo",
      "E-mail marketing",
      "Google Analytics",
      "Atendimento à imprensa"
    ]
  },
  {
    id: "gestao",
    label: "Gestão e liderança",
    items: [
      "Gestão de equipes",
      "Gestão de projetos",
      "Planejamento estratégico",
      "Indicadores de desempenho (KPIs)",
      "Feedback e desenvolvimento de pessoas",
      "Gestão de orçamento",
      "Melhoria de processos",
      "Gestão de conflitos",
      "Recrutamento e seleção",
      "Treinamento de equipes"
    ]
  },
  {
    id: "industria",
    label: "Indústria e manutenção",
    items: [
      "Operação de máquinas",
      "Manutenção preventiva",
      "Manutenção corretiva",
      "Leitura de desenho técnico",
      "Controle de qualidade",
      "Normas regulamentadoras (NRs)",
      "Elétrica básica",
      "Solda",
      "5S",
      "Lean manufacturing"
    ]
  }
];

/** Frases para o resumo profissional, por perfil. */
export const summaryGroups: SuggestionGroup[] = [
  {
    id: "primeiro-emprego",
    label: "Primeiro emprego",
    items: [
      "Em busca da primeira oportunidade profissional, com vontade de aprender e de contribuir com a equipe desde o primeiro dia.",
      "Estudante de [curso], com facilidade para aprender rápido e interesse em desenvolver experiência prática na área.",
      "Perfil organizado e responsável, com boa comunicação e facilidade para trabalhar em equipe.",
      "Tenho familiaridade com computador e internet e me adapto bem a novas ferramentas e rotinas."
    ]
  },
  {
    id: "transicao",
    label: "Mudança de área",
    items: [
      "Profissional em transição para a área de [nova área], trazendo experiência em [área anterior] e habilidades como organização e atendimento.",
      "Experiência anterior em [área] que agrega visão prática, foco em resultado e facilidade para lidar com pessoas.",
      "Venho me preparando com cursos em [tema] e busco aplicar esse conhecimento em um novo desafio."
    ]
  },
  {
    id: "atendimento-vendas",
    label: "Atendimento e vendas",
    items: [
      "Experiência em atendimento ao cliente, com foco em cordialidade, agilidade e solução de problemas.",
      "Profissional de vendas com facilidade para entender a necessidade do cliente e construir relacionamentos duradouros.",
      "Acostumado(a) a trabalhar com metas, mantendo a qualidade do atendimento mesmo em períodos de alto movimento.",
      "Comunicação clara e escuta atenta, o que ajuda a transformar reclamações em clientes satisfeitos."
    ]
  },
  {
    id: "administrativo",
    label: "Administrativo",
    items: [
      "Experiência em rotinas administrativas, com organização, atenção aos detalhes e cumprimento de prazos.",
      "Perfil analítico, com domínio de planilhas e facilidade para organizar informações e documentos.",
      "Atuação no apoio a diferentes áreas da empresa, contribuindo para processos mais ágeis e organizados."
    ]
  },
  {
    id: "tecnologia",
    label: "Tecnologia",
    items: [
      "Desenvolvedor(a) com experiência em [tecnologias], focado(a) em código limpo, testes e entregas frequentes.",
      "Experiência na construção de aplicações web, do levantamento de requisitos à publicação em produção.",
      "Gosto de resolver problemas com tecnologia e de trabalhar perto do time de produto e dos usuários.",
      "Interesse constante por aprender novas ferramentas e por compartilhar conhecimento com a equipe."
    ]
  },
  {
    id: "saude",
    label: "Saúde",
    items: [
      "Profissional de saúde com foco em atendimento humanizado, segurança do paciente e trabalho em equipe multidisciplinar.",
      "Experiência em rotinas assistenciais, com atenção aos protocolos e cuidado no registro das informações.",
      "Calma e empatia para lidar com pacientes e familiares em situações delicadas."
    ]
  },
  {
    id: "educacao",
    label: "Educação",
    items: [
      "Educador(a) com experiência em [etapa de ensino], comprometido(a) com o aprendizado e o desenvolvimento de cada aluno.",
      "Planejamento de aulas dinâmicas, com uso de recursos digitais e atenção às diferentes formas de aprender.",
      "Boa relação com alunos, famílias e equipe pedagógica."
    ]
  },
  {
    id: "logistica",
    label: "Logística e operações",
    items: [
      "Experiência em operações de estoque e expedição, com foco em organização, agilidade e segurança.",
      "Cuidado com a conferência de mercadorias e com o cumprimento das normas de segurança do trabalho.",
      "Disponibilidade de horário e facilidade para trabalhar em ritmo intenso."
    ]
  },
  {
    id: "lideranca",
    label: "Liderança",
    items: [
      "Gestor(a) com experiência na liderança de equipes, no acompanhamento de indicadores e na melhoria de processos.",
      "Histórico de desenvolver pessoas, dar feedback com clareza e manter o time engajado com as metas.",
      "Visão estratégica aliada à execução: transformo objetivos em planos de ação e acompanho os resultados."
    ]
  }
];

/** Topicos para descrever experiencias. Comecam com verbo; inclua numeros reais quando tiver. */
export const experienceGroups: SuggestionGroup[] = [
  {
    id: "atendimento",
    label: "Atendimento",
    items: [
      "Atendi clientes presencialmente e por telefone, tirando dúvidas e resolvendo problemas.",
      "Registrei e acompanhei solicitações até a solução, mantendo o cliente informado.",
      "Operei o caixa e fiz o fechamento diário sem divergências.",
      "Recebi elogios de clientes pela cordialidade e agilidade no atendimento."
    ]
  },
  {
    id: "vendas",
    label: "Vendas",
    items: [
      "Atingi as metas mensais de vendas da loja em [número] meses.",
      "Prospectei novos clientes e ampliei a carteira da região.",
      "Organizei a exposição dos produtos, o que facilitou a compra e aumentou as vendas por impulso.",
      "Fiz o pós-venda dos clientes, gerando novas compras e indicações."
    ]
  },
  {
    id: "administrativo",
    label: "Administrativo",
    items: [
      "Controlei contas a pagar e a receber, garantindo pagamentos em dia.",
      "Organizei o arquivo físico e digital, reduzindo o tempo para encontrar documentos.",
      "Montei planilhas de controle que deram mais visibilidade aos gastos da área.",
      "Apoiei o departamento pessoal com admissões, férias e controle de ponto."
    ]
  },
  {
    id: "tecnologia",
    label: "Tecnologia",
    items: [
      "Desenvolvi funcionalidades em [tecnologia] usadas diariamente por [número] usuários.",
      "Criei testes automatizados que reduziram erros em produção.",
      "Melhorei o desempenho de páginas e consultas lentas.",
      "Participei de revisões de código e ajudei na integração de novas pessoas ao time."
    ]
  },
  {
    id: "logistica",
    label: "Logística",
    items: [
      "Recebi, conferi e armazenei mercadorias, mantendo o estoque organizado.",
      "Separei e expedi pedidos dentro do prazo, com baixo índice de erros.",
      "Participei dos inventários periódicos e ajudei a corrigir divergências.",
      "Segui as normas de segurança e não tive registros de acidentes."
    ]
  },
  {
    id: "lideranca",
    label: "Liderança",
    items: [
      "Liderei uma equipe de [número] pessoas, com acompanhamento de metas e reuniões de feedback.",
      "Implantei melhorias no processo que reduziram retrabalho e prazos.",
      "Treinei novos colaboradores e criei materiais de integração.",
      "Acompanhei indicadores e apresentei resultados para a gerência."
    ]
  },
  {
    id: "geral",
    label: "Qualquer área",
    items: [
      "Assumi novas responsabilidades ao longo do tempo pela confiança da liderança.",
      "Propus melhorias na rotina que foram adotadas pela equipe.",
      "Cumpri prazos e mantive a qualidade mesmo em períodos de alta demanda.",
      "Trabalhei em conjunto com outras áreas para resolver problemas dos clientes."
    ]
  }
];

/** Minusculas e sem acento, para buscar e comparar ("Comunicacao" = "comunicação"). */
export const normalizeSuggestion = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** Trecho entre colchetes para completar, como [curso] ou [número]. */
export const PLACEHOLDER_PATTERN = /\[[^\]\n]{2,40}\]/;
