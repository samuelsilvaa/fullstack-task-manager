const API_URL = import.meta.env.VITE_API_URL

let accessToken = null // só na memória, não no localStorage

export const lerToken = () => accessToken

export const salvarToken = (token) => {
    accessToken = token
}
export const apagarToken = () => {
    accessToken = null
}

let renovando = null // a renovação em andamento (uma só por vez)


async function renovar() {

    // se ja existe uma renovação em andamento: return renovando
    if (renovando) {
        return renovando
    }

    // se não existe uma renovação em andamento: criar uma nova
    renovando = (async () => {
        try {
            const resposta = await fetch(`${API_URL}/auth/refresh`, {
                method: 'POST',
                credentials: 'include'
            })

            // se resposta.ok: salvar o novo token e retornar true
            if (resposta.ok) {
                const dados = await resposta.json()
                salvarToken(dados.token)
                return true
            } else {
                apagarToken()
                return false
            }
        // se deu erro: apagar o token e retornar false
        } catch (erro) {
            apagarToken()
            return false
        }
    })().finally(() => {
        renovando = null
    })

    return renovando

}


async function enviar(caminho, { metodo, corpo }) {
    const token = lerToken()

    const cabecalhos = {
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...(corpo && { 'Content-Type': 'application/json' })
    }

    const resposta = await fetch(`${API_URL}${caminho}`, {
        method: metodo,
        headers: cabecalhos,
        body: corpo ? JSON.stringify(corpo) : undefined,
        credentials: 'include'
    })

    return resposta

}




// função principal da api, que vai ser usada nos componentes
export async function api(caminho, { metodo = 'GET', corpo } = {}) {
    // havia token? guarda um boolean
    const tinhaToken = accessToken !== null 

    let resposta = await enviar(caminho, { metodo, corpo })

    // se a resposta for 401 e havia token, tentar renovar
    if (resposta.status === 401 && tinhaToken) {
        const renovou = await renovar()

        if(renovou) {
            resposta = await enviar(caminho, { metodo, corpo })
        }
        // se não renovou, apagar o token e disparar evento de sessão expirada
        if(resposta.status === 401) {
            apagarToken()
            window.dispatchEvent(new Event('sessao-expirada'))
        }
        
    }

    return resposta

}

// usado pelo App ao abrir a página
export const restaurarSessao = async () => renovar() 