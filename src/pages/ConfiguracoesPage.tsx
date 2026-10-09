import { useState } from 'react'
import {
  aplicarPreferencias,
  carregarPreferencias,
  salvarPreferencias,
  type Preferencias,
} from '@/features/configuracoes/preferencias'
import { Secao } from '@/components/Secao'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const OPCOES: { chave: keyof Preferencias; titulo: string; descricao: string }[] = [
  {
    chave: 'compactMode',
    titulo: 'Modo compacto',
    descricao: 'Reduz o espaçamento das tabelas para caber mais linhas na tela.',
  },
  {
    chave: 'reducedMotion',
    titulo: 'Redução de animações',
    descricao: 'Desliga transições e animações, independente da preferência do sistema.',
  },
  {
    chave: 'autoCollapseSidebar',
    titulo: 'Iniciar com menu lateral recolhido',
    descricao:
      'O menu abre sempre recolhido, mesmo se você tiver expandido da última vez.',
  },
]

export function ConfiguracoesPage() {
  const [preferencias, setPreferencias] = useState(carregarPreferencias)

  function alternar(chave: keyof Preferencias, valor: boolean) {
    const atualizadas = { ...preferencias, [chave]: valor }
    setPreferencias(atualizadas)
    salvarPreferencias(atualizadas)
    aplicarPreferencias(atualizadas)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <CabecalhoPagina
        titulo="Configurações"
        descricao="Valem para este navegador e mudam na hora."
      />
      <Secao titulo="Preferências">
        <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
          {OPCOES.map(({ chave, titulo, descricao }) => (
            <li key={chave} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <Label htmlFor={`pref-${chave}`} className="text-corpo font-medium">
                  {titulo}
                </Label>
                <p
                  id={`pref-${chave}-descricao`}
                  className="text-meta text-muted-foreground mt-0.5"
                >
                  {descricao}
                </p>
              </div>
              <Switch
                id={`pref-${chave}`}
                aria-describedby={`pref-${chave}-descricao`}
                checked={preferencias[chave]}
                onCheckedChange={(valor) => alternar(chave, valor)}
              />
            </li>
          ))}
        </ul>
      </Secao>
    </div>
  )
}
