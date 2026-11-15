import { useEffect, useState } from 'react'
import { api, apagarToken, restaurarSessao } from './api.js'
import Auth from './Auth.jsx'
import Tarefas from './Tarefas.jsx'

function App() {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [aviso, setAviso] = useState('')

  // Tenta restaurar a sessão usando o cookie HttpOnly ao abrir ou atualizar a página
  useEffect(() => {

    // Remove tokens antigos caso o usuário tenha usado a versão anterior (baseada em localStorage)
    localStorage.removeItem('token')

    async function verificarSessao() {

      try {
        const ok = await restaurarSessao()

        if (ok) {
          const resposta = await api('/usuarios/me')

          if (resposta.ok) {
            setUsuario(await resposta.json())
          }
        }
      } catch {
        // API fora do ar
        // Ignora falhas de rede na inicialização para permitir que a tela de login seja exibida
      } finally {
        setCarregando(false)
      }
    }

    verificarSessao()
  }, [])

  // Escuta o evento global disparado pelo api.js quando o refresh token também expira
  useEffect(() => {
    const tratar = () => {
      setUsuario(null)
      setAviso('Sessão expirada. Entre novamente.')
    }

    window.addEventListener('sessao-expirada', tratar)

    return () => {
      window.removeEventListener('sessao-expirada', tratar)
    }
  }, [])

  async function sair() { // quando sair apaga tudo
    try {
      // invalida o cookie de sessão no servidor
      await api('/auth/logout', { metodo: 'POST' })

    } catch {
       // continua o logout localmente mesmo se a API estiver indisponivel
    }

    apagarToken()
    setUsuario(null)
    setAviso('')
  }

  if (carregando) {
    return <p>Carregando...</p>
  }

  // Redireciona para autenticação caso não haja usuário logado
  if (!usuario) {
    return (
      <>
        {aviso && <p className="msg-aviso">{aviso}</p>}
        <Auth aoLogar={setUsuario} />
      </>
    )
  }

  return ( //parte principal quando o login é bem sucedido
    <div>
      
      <Tarefas/>

      <button onClick={sair}>Sair</button>
    </div>
  )
}

export default App