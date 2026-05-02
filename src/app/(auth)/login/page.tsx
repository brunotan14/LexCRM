export const dynamic = 'force-dynamic'

import { LoginForm } from './login-form'
import { Scale } from 'lucide-react'

export default function LoginPage() {
  return (
    <div
      className="relative flex min-h-screen overflow-hidden"
      style={{ background: 'oklch(0.09 0.006 264)' }}
    >
      {/* Painel esquerdo — editorial */}
      <div
        className="relative hidden lg:flex lg:w-[46%] flex-col justify-between p-12"
        style={{
          background: 'oklch(0.11 0.007 264)',
          borderRight: '1px solid oklch(1 0 0 / 6%)',
        }}
      >
        {/* Ornamento de fundo sutil */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 80% 60% at 50% 100%, oklch(0.74 0.11 76 / 6%) 0%, transparent 70%)',
          }}
          aria-hidden
        />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{
              background: 'oklch(0.74 0.11 76 / 12%)',
              border: '1px solid oklch(0.74 0.11 76 / 28%)',
            }}
          >
            <Scale className="h-5 w-5" style={{ color: 'oklch(0.74 0.11 76)' }} />
          </div>
          <div>
            <span
              className="text-xl font-semibold leading-none"
              style={{
                fontFamily: "'Crimson Pro', Georgia, serif",
                color: 'oklch(0.93 0.008 60)',
                letterSpacing: '-0.02em',
              }}
            >
              LexFlow
            </span>
            <p
              className="text-[11px] leading-none mt-0.5"
              style={{ color: 'oklch(0.50 0.01 264)' }}
            >
              CRM para Advogados Criminalistas
            </p>
          </div>
        </div>

        {/* Citação editorial */}
        <div className="relative space-y-6">
          <div
            className="h-px w-12"
            style={{ background: 'oklch(0.74 0.11 76 / 50%)' }}
            aria-hidden
          />
          <blockquote>
            <p
              className="text-3xl font-light leading-snug"
              style={{
                fontFamily: "'Crimson Pro', Georgia, serif",
                color: 'oklch(0.88 0.008 60)',
                letterSpacing: '-0.02em',
              }}
            >
              "A defesa técnica não&nbsp;é&nbsp;um privilégio — é&nbsp;a fundação do Estado&nbsp;democrático."
            </p>
          </blockquote>
          <div className="space-y-1">
            <p
              className="text-sm font-medium"
              style={{ color: 'oklch(0.74 0.11 76)' }}
            >
              Princípio da Ampla Defesa
            </p>
            <p
              className="text-xs"
              style={{ color: 'oklch(0.45 0.01 264)' }}
            >
              Art. 5º, LV — Constituição Federal de 1988
            </p>
          </div>
        </div>

        {/* Rodapé editorial */}
        <p
          className="relative text-xs"
          style={{ color: 'oklch(0.38 0.008 264)' }}
        >
          Desenvolvido para a advocacia criminal brasileira
        </p>
      </div>

      {/* Painel direito — formulário */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Logo mobile */}
        <div className="mb-10 flex items-center gap-2.5 lg:hidden">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-md"
            style={{
              background: 'oklch(0.74 0.11 76 / 12%)',
              border: '1px solid oklch(0.74 0.11 76 / 28%)',
            }}
          >
            <Scale className="h-4.5 w-4.5" style={{ color: 'oklch(0.74 0.11 76)' }} />
          </div>
          <span
            className="text-xl font-semibold"
            style={{
              fontFamily: "'Crimson Pro', Georgia, serif",
              color: 'oklch(0.93 0.008 60)',
            }}
          >
            LexFlow
          </span>
        </div>

        <div className="w-full max-w-sm">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
