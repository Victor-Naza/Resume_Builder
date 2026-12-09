import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ResumeDto } from "@curriculo/shared";
import { ArrowDownTrayIcon, LockClosedIcon } from "@heroicons/react/20/solid";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import {
  apiErrorCode,
  apiErrorStatus,
  downloadPublicPdfRequest,
  getPublicResumeRequest,
  unlockPublicResumeRequest
} from "../models/resumes";
import { downloadBlob } from "../models/utils/download";
import { ResumeDocument } from "../views/document/ResumeDocument";
import { resolvePageSettings } from "../views/document/page-settings";

/** O acesso liberado pela senha dura so enquanto a aba estiver aberta. */
const accessKey = (token: string) => `curriculo:share-access:${token}`;
const readAccess = (token: string) => {
  try {
    return window.sessionStorage.getItem(accessKey(token));
  } catch {
    return null;
  }
};
const writeAccess = (token: string, access: string | null) => {
  try {
    if (access) {
      window.sessionStorage.setItem(accessKey(token), access);
    } else {
      window.sessionStorage.removeItem(accessKey(token));
    }
  } catch {
    // sessionStorage bloqueado: o acesso fica so em memoria.
  }
};

const unlockErrorText = (error: unknown) => {
  if (apiErrorCode(error) === "WRONG_PASSWORD") {
    return "Senha incorreta.";
  }
  return error instanceof Error && error.message ? error.message : "Não foi possível verificar a senha. Tente de novo.";
};

const PasswordGate = ({ token, onUnlock }: { token: string; onUnlock: (access: string) => void }) => {
  const [password, setPassword] = useState("");
  const unlock = useMutation({
    mutationFn: () => unlockPublicResumeRequest(token, password),
    onSuccess: ({ access }) => onUnlock(access),
    onError: () => setPassword("")
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password && !unlock.isPending) {
      unlock.mutate();
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-slate-100 p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-md">
        <LockClosedIcon className="h-6 w-6 text-teal" aria-hidden />
        <h1 className="mt-3 font-heading text-xl font-bold text-ink">Currículo protegido</h1>
        <p className="mt-1 text-sm text-ink/65">Digite a senha que você recebeu junto com o link.</p>
        <label htmlFor="share-password" className="mt-5 block text-sm font-semibold text-ink">
          Senha
        </label>
        <input
          id="share-password"
          type="password"
          autoComplete="off"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={unlock.isError || undefined}
          aria-describedby={unlock.isError ? "share-password-error" : undefined}
          className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
        {unlock.isError ? (
          <p id="share-password-error" role="alert" className="mt-2 text-sm text-red-700">
            {unlockErrorText(unlock.error)}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!password || unlock.isPending}
          className="mt-4 w-full rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal/90 disabled:opacity-60"
        >
          {unlock.isPending ? "Verificando…" : "Ver currículo"}
        </button>
      </form>
    </div>
  );
};

/** Pagina aberta por quem recebeu o link: so leitura, sem login, fora de buscadores. */
export const PublicResumePage = () => {
  const { token = "" } = useParams<{ token: string }>();
  const queryClient = useQueryClient();
  const [access, setAccess] = useState<string | null>(() => readAccess(token));
  const query = useQuery({
    queryKey: ["public-resume", token, access],
    queryFn: () => getPublicResumeRequest(token, access),
    retry: false,
    staleTime: Number.POSITIVE_INFINITY
  });
  const passwordRequired = apiErrorCode(query.error) === "PASSWORD_REQUIRED";

  const changeAccess = (next: string | null) => {
    writeAccess(token, next);
    setAccess(next);
  };

  const pdf = useMutation({
    mutationFn: () => downloadPublicPdfRequest(token, access),
    onSuccess: ({ blob, fileName }) => downloadBlob(blob, fileName),
    onError: (error) => {
      // Acesso expirou ou a senha mudou: pede a senha de novo.
      if (apiErrorStatus(error) === 401) {
        // Descarta o cache para a pagina perguntar de novo a API (inclusive se a senha foi criada agora).
        void queryClient.resetQueries({ queryKey: ["public-resume", token] });
        changeAccess(null);
      }
    }
  });
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [query.data]);

  const data = query.data;
  const name = data?.content.header.fullName.trim() || data?.title || "Currículo";

  useEffect(() => {
    if (data) {
      document.title = `${name} · Currículo`;
    }
  }, [data, name]);

  useEffect(() => {
    // Acesso guardado ficou invalido (senha trocada ou expirada): descarta.
    if (passwordRequired && access) {
      writeAccess(token, null);
      setAccess(null);
    }
  }, [passwordRequired, access, token]);

  if (passwordRequired) {
    return <PasswordGate token={token} onUnlock={changeAccess} />;
  }

  if (query.isLoading) {
    return <p className="grid min-h-screen place-items-center text-sm text-ink/60">Carregando currículo…</p>;
  }

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink">Link indisponível</h1>
          <p className="mt-2 text-sm text-ink/65">Este link não existe ou foi desativado por quem o compartilhou.</p>
        </div>
      </div>
    );
  }

  const resume: ResumeDto = { ...data, id: token, userId: "", createdAt: data.updatedAt };
  const page = resolvePageSettings(resume.theme);
  const zoom = frameWidth ? Math.min(1, (frameWidth - 24) / page.width) : 1;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-black/10 bg-white px-4 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-base font-bold text-ink">{name}</h1>
          <p className="text-xs text-ink/55">Atualizado em {new Date(data.updatedAt).toLocaleDateString("pt-BR")}</p>
        </div>
        {pdf.isError && apiErrorStatus(pdf.error) !== 401 ? (
          <p role="alert" className="hidden text-xs text-red-700 sm:block">
            Não foi possível gerar o PDF.
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => pdf.mutate()}
          disabled={pdf.isPending}
          className="flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal/90 disabled:opacity-60"
        >
          <ArrowDownTrayIcon className="h-4 w-4" aria-hidden />
          {pdf.isPending ? "Gerando PDF…" : "Baixar PDF"}
        </button>
      </header>

      <main ref={frameRef} className="mx-auto max-w-[900px] px-3 py-6">
        {frameWidth > 0 ? (
          <div className="mx-auto" style={{ width: page.width * zoom, height: pageCount * page.height * zoom }}>
            <div className="origin-top-left" style={{ width: page.width, transform: `scale(${zoom})` }}>
              <ResumeDocument resume={resume} className="shadow-md" onLayout={(layout) => setPageCount(layout.pageCount)} />
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
};
