'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

const schema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})
type FormData = z.infer<typeof schema>

export function LoginForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setIsLoading(true)
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
        })
        if (error) throw error
        toast.success('Conta criada! Verifique seu e-mail.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        })
        if (error) throw error
        router.push('/kanban')
        router.refresh()
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao autenticar'
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Header do form */}
      <div className="space-y-1">
        <h1
          className="text-2xl font-semibold leading-tight"
          style={{
            fontFamily: "'Crimson Pro', Georgia, serif",
            color: 'oklch(0.93 0.008 60)',
            letterSpacing: '-0.02em',
          }}
        >
          {isSignUp ? 'Criar sua conta' : 'Acesso ao escritório'}
        </h1>
        <p
          className="text-sm"
          style={{ color: 'oklch(0.52 0.01 264)' }}
        >
          {isSignUp
            ? '14 dias grátis, sem cartão de crédito'
            : 'Entre com suas credenciais de acesso'}
        </p>
      </div>

      {/* Divider dourado */}
      <div
        className="h-px w-8"
        style={{ background: 'oklch(0.74 0.11 76 / 60%)' }}
        aria-hidden
      />

      {/* Formulário */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-1.5">
          <Label
            htmlFor="email"
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: 'oklch(0.52 0.01 264)' }}
          >
            E-mail
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="advogado@escritorio.com.br"
            className="h-10 text-sm placeholder:text-[oklch(0.35_0.008_264)]"
            style={{
              background: 'oklch(0.14 0.007 264)',
              border: '1px solid oklch(1 0 0 / 10%)',
              color: 'oklch(0.93 0.008 60)',
            }}
            {...register('email')}
          />
          {errors.email && (
            <p
              className="text-xs"
              style={{ color: 'oklch(0.65 0.22 27)' }}
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="password"
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: 'oklch(0.52 0.01 264)' }}
          >
            Senha
          </Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            className="h-10 text-sm placeholder:text-[oklch(0.35_0.008_264)]"
            style={{
              background: 'oklch(0.14 0.007 264)',
              border: '1px solid oklch(1 0 0 / 10%)',
              color: 'oklch(0.93 0.008 60)',
            }}
            {...register('password')}
          />
          {errors.password && (
            <p
              className="text-xs"
              style={{ color: 'oklch(0.65 0.22 27)' }}
            >
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Botão primário — dourado */}
        <Button
          type="submit"
          className="mt-2 h-10 w-full text-sm font-semibold tracking-wide transition-opacity disabled:opacity-60"
          style={{
            background: 'oklch(0.74 0.11 76)',
            color: 'oklch(0.12 0.007 264)',
            border: 'none',
          }}
          disabled={isLoading}
        >
          {isLoading
            ? 'Verificando...'
            : isSignUp
            ? 'Criar conta grátis'
            : 'Entrar'}
        </Button>

        {/* Toggle login / cadastro */}
        <button
          type="button"
          className="w-full text-center text-xs transition-colors"
          style={{ color: 'oklch(0.45 0.01 264)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'oklch(0.74 0.11 76)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'oklch(0.45 0.01 264)'
          }}
          onClick={() => setIsSignUp(!isSignUp)}
        >
          {isSignUp ? 'Já possuo uma conta — entrar' : 'Ainda não tenho conta — criar agora'}
        </button>
      </form>

      {/* Nota de rodapé */}
      <p
        className="text-center text-[11px] leading-relaxed"
        style={{ color: 'oklch(0.35 0.008 264)' }}
      >
        Seus dados são protegidos com criptografia de ponta a ponta e armazenados no Brasil.
      </p>
    </div>
  )
}
