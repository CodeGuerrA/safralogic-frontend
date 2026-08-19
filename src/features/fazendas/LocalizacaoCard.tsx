import { CircleCheck, MapPin, MapPinned, Pencil } from 'lucide-react'
import type { Fazenda } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LocalizacaoPreview } from './LocalizacaoPreview'

interface LocalizacaoCardProps {
  readonly fazenda: Fazenda
  readonly aoEditar: () => void
}

/**
 * Card de localização da página de detalhe: mostra de relance se a fazenda já
 * foi localizada e onde ela fica. Editar é sempre pelo diálogo — aqui só se
 * consulta.
 */
export function LocalizacaoCard({ fazenda, aoEditar }: LocalizacaoCardProps) {
  const { latitude, longitude } = fazenda
  const temLocalizacao = latitude !== null && longitude !== null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="text-muted-foreground size-4" aria-hidden />
          Localização
        </CardTitle>
        {/*
         * Rótulo nunca é só "Editar": já existe um botão "Editar" (a fazenda
         * inteira) no cabeçalho da página, e dois controles com o mesmo nome
         * acessível na mesma tela deixam o leitor de tela ambíguo.
         */}
        <Button variant="secondary" size="sm" onClick={aoEditar}>
          <Pencil aria-hidden />
          {temLocalizacao ? 'Editar localização' : 'Marcar localização'}
        </Button>
      </CardHeader>

      <CardContent>
        {temLocalizacao ? (
          <>
            {/* Ícone + texto, nunca só a cor verde (WCAG 1.4.1). */}
            <Badge variant="success">
              <CircleCheck className="size-3.5" aria-hidden />
              Localização definida
            </Badge>

            <div className="mt-3">
              <LocalizacaoPreview latitude={latitude} longitude={longitude} />
            </div>

            {/*
             * 6 casas sempre: a largura fica estável entre uma coordenada e
             * outra, então o texto não "pula" ao reeditar.
             */}
            <p className="text-muted-foreground mt-2 text-xs tabular-nums">
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </p>
          </>
        ) : (
          <div className="bg-muted text-muted-foreground flex flex-col items-center justify-center rounded-lg px-4 py-8 text-center">
            <MapPinned className="mb-3 size-7 opacity-60" aria-hidden />
            <span className="text-sm">
              Esta fazenda ainda não foi localizada no mapa.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
