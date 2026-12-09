import { useState, type FormEvent } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { ArrowTopRightOnSquareIcon, LinkIcon, LockClosedIcon, LockOpenIcon, XMarkIcon } from "@heroicons/react/20/solid";
import { sharePasswordSchema, type ResumeShareDto } from "@curriculo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  disableShareRequest,
  enableShareRequest,
  getShareRequest,
  publicResumeUrl,
  removeSharePasswordRequest,
  setSharePasswordRequest
} from "../../models/resumes";
import { iconButtonClass } from "./PanelShell";

interface ShareDialogProps {
  resumeId: string;
  open: boolean;
  onClose: () => void;
}

const errorText = (error: unknown) => (error instanceof Error && error.message ? error.message : "Algo deu errado. Tente de novo.");

interface SharePasswordSectionProps {
  resumeId: string;
  share: ResumeShareDto;
  onChange: (share: ResumeShareDto) => void;
}

/** Senha opcional do link: quem abre precisa digita-la antes de ver o curriculo. */
const SharePasswordSection = ({ resumeId, share, onChange }: SharePasswordSectionProps) => {
  const [editing, setEditing] = useState(false);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [validation, setValidation] = useState<string | null>(null);

  const closeForm = () => {
    setEditing(false);
    setPassword("");
    setVisible(false);
    setValidation(null);
  };

  const save = useMutation({
    mutationFn: (value: string) => setSharePasswordRequest(resumeId, value),
    onSuccess: (next) => {
      onChange(next);
      closeForm();
    }
  });
  const remove = useMutation({
    mutationFn: () => removeSharePasswordRequest(resumeId),
    onSuccess: onChange
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = sharePasswordSchema.safeParse({ password });
    if (!parsed.success) {
      setValidation(parsed.error.issues[0]?.message ?? "Senha inválida.");
      return;
    }
    setValidation(null);
    save.mutate(parsed.data.password);
  };

  const error = validation ?? (save.error ? errorText(save.error) : remove.error ? errorText(remove.error) : null);

  return (
    <div className="rounded-xl border border-black/10 p-3">
      {share.passwordProtected ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink" data-testid="share-password-status">
          <LockClosedIcon className="h-4 w-4 text-teal" aria-hidden />
          Protegido por senha
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink" data-testid="share-password-status">
          <LockOpenIcon className="h-4 w-4 text-ink/50" aria-hidden />
          Sem senha
        </p>
      )}
      <p className="mt-0.5 text-xs text-ink/60">
        {share.passwordProtected
          ? "Envie a senha separada do link. Ao trocar a senha, quem já abriu precisa digitar a nova."
          : "Qualquer pessoa com o link consegue ver o currículo."}
      </p>

      {editing ? (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <label htmlFor="share-new-password" className="block text-xs font-semibold text-ink">
            {share.passwordProtected ? "Nova senha" : "Senha do link"}
          </label>
          <div className="flex gap-2">
            <input
              id="share-new-password"
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(error) || undefined}
              className="min-w-0 flex-1 rounded-lg border border-black/15 px-3 py-2 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
            <button
              type="button"
              onClick={() => setVisible((current) => !current)}
              className="rounded-lg border border-black/15 px-3 py-2 text-xs font-semibold text-ink/70"
            >
              {visible ? "Ocultar" : "Mostrar"}
            </button>
          </div>
          <p className="text-xs text-ink/55">Mínimo de 6 caracteres. A senha não fica visível depois de salva.</p>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={save.isPending}
              className="rounded-lg bg-teal px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {save.isPending ? "Salvando…" : "Salvar senha"}
            </button>
            <button type="button" onClick={closeForm} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-ink/70">
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <button type="button" onClick={() => setEditing(true)} className="font-semibold text-teal">
            {share.passwordProtected ? "Trocar senha" : "Exigir senha"}
          </button>
          {share.passwordProtected ? (
            <button
              type="button"
              onClick={() => remove.mutate()}
              disabled={remove.isPending}
              className="font-semibold text-red-700 disabled:opacity-60"
            >
              {remove.isPending ? "Removendo…" : "Remover senha"}
            </button>
          ) : null}
        </div>
      )}

      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export const ShareDialog = ({ resumeId, open, onClose }: ShareDialogProps) => {
  const queryClient = useQueryClient();
  const queryKey = ["resume-share", resumeId];
  const [copied, setCopied] = useState(false);
  const [confirmingDisable, setConfirmingDisable] = useState(false);

  const shareQuery = useQuery({ queryKey, queryFn: () => getShareRequest(resumeId), enabled: open, retry: false });
  const enableMutation = useMutation({
    mutationFn: () => enableShareRequest(resumeId),
    onSuccess: (share) => queryClient.setQueryData(queryKey, share)
  });
  const disableMutation = useMutation({
    mutationFn: () => disableShareRequest(resumeId),
    onSuccess: () => {
      queryClient.setQueryData(queryKey, null);
      setConfirmingDisable(false);
    }
  });

  const share = shareQuery.data;
  const url = share ? publicResumeUrl(share.token) : "";
  const error = shareQuery.error ?? enableMutation.error ?? disableMutation.error;

  const copy = async () => {
    await navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const close = () => {
    setConfirmingDisable(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} className="relative z-50">
      <div className="fixed inset-0 bg-black/40" aria-hidden />
      <div className="fixed inset-0 grid place-items-center p-4">
        <DialogPanel className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <DialogTitle className="font-heading text-lg font-bold text-ink">Compartilhar por link</DialogTitle>
            <button type="button" onClick={close} aria-label="Fechar" className={iconButtonClass}>
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-1 text-sm text-ink/65">
            Quem tiver o link (e a senha, se você definir uma) vê a versão mais recente do currículo e pode baixar o PDF, sem
            precisar de conta. O link não é listado em buscadores.
          </p>

          {shareQuery.isLoading ? <p className="mt-5 text-sm text-ink/60">Carregando…</p> : null}

          {!shareQuery.isLoading && !share && !error ? (
            <button
              type="button"
              onClick={() => enableMutation.mutate()}
              disabled={enableMutation.isPending}
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              <LinkIcon className="h-4 w-4" aria-hidden />
              {enableMutation.isPending ? "Criando…" : "Criar link público"}
            </button>
          ) : null}

          {share ? (
            <div className="mt-5 space-y-3">
              <div className="flex gap-2">
                <input
                  readOnly
                  value={url}
                  aria-label="Link público"
                  onFocus={(event) => event.target.select()}
                  className="min-w-0 flex-1 rounded-lg border border-black/15 bg-slate-50 px-3 py-2 font-mono text-xs text-ink"
                />
                <button type="button" onClick={() => void copy()} className="rounded-lg bg-teal px-3 py-2 text-sm font-semibold text-white">
                  {copied ? "Copiado" : "Copiar"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink/60">
                <span data-testid="share-views">
                  {share.views} {share.views === 1 ? "visualização" : "visualizações"}
                </span>
                <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-teal">
                  Abrir <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" aria-hidden />
                </a>
                {confirmingDisable ? (
                  <span className="ml-auto flex items-center gap-2">
                    O link atual deixa de funcionar.
                    <button
                      type="button"
                      onClick={() => disableMutation.mutate()}
                      disabled={disableMutation.isPending}
                      className="font-semibold text-red-700"
                    >
                      Desativar
                    </button>
                    <button type="button" onClick={() => setConfirmingDisable(false)} className="font-semibold text-ink/70">
                      Cancelar
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmingDisable(true)} className="ml-auto font-semibold text-red-700">
                    Desativar link
                  </button>
                )}
              </div>
              <SharePasswordSection
                key={share.token}
                resumeId={resumeId}
                share={share}
                onChange={(next) => queryClient.setQueryData(queryKey, next)}
              />
            </div>
          ) : null}

          {error ? <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errorText(error)}</p> : null}
        </DialogPanel>
      </div>
    </Dialog>
  );
};
