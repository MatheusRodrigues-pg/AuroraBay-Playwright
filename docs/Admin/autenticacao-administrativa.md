# Especificação: Autenticação Administrativa

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-ADM-01`, `RN-ADM-02`, `RN-ADM-03`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R30 | Acesso à área administrativa exige autenticação válida; sessão ausente, inválida ou expirada impede o acesso e redireciona para autenticação. | Explícita | Prazo de expiração da sessão a confirmar (ver P10). |
| R31 | Perfis administrativos ativos (`Administrador` e `Recepcionista`) acessam o painel identificados com nome e perfil. | Explícita | |
| R32 | Usuário administrativo inativo é impedido de se autenticar, mesmo com credenciais corretas. | Explícita | |
| R33 | Encerrar a sessão invalida o acesso administrativo subsequente até novo login. | Explícita | |

---

**Funcionalidade:** Autenticação na área administrativa  
**Como** membro da equipe do hotel, **eu quero** me autenticar na área administrativa, **para que** apenas pessoas autorizadas acessem as operações internas.

## Caminho principal

**Esquema do Cenário:** Autenticar usuários administrativos ativos  
*Regra de origem: R30, R31*  
**Dado** que existe um usuário ativo com perfil <perfil>  
**Quando** eu me autentico com credenciais válidas desse usuário  
**Então** eu devo acessar o painel administrativo identificado com meu nome e perfil <perfil>

**Exemplos:**

| perfil |
|---|
| Administrador |
| Recepcionista |

**Cenário:** Encerrar sessão administrativa  
*Regra de origem: R33*  
**Dado** que estou autenticado na área administrativa  
**Quando** eu encerro minha sessão  
**Então** minha sessão deve ser encerrada  
**E** tentativas seguintes de acessar recursos administrativos devem exigir nova autenticação

## Exceções e casos limite

**Esquema do Cenário:** Impedir autenticação com credenciais inválidas ou usuário inativo  
*Regra de origem: R30, R32*  
**Quando** eu tento me autenticar com <situacao>  
**Então** o acesso administrativo deve ser negado  
**E** eu devo ser informado do motivo

**Exemplos:**

| situacao |
|---|
| senha incorreta para usuário cadastrado |
| e-mail não cadastrado |
| usuário cadastrado porém desativado |
| e-mail ou senha não informados |

**Cenário:** Bloquear acesso à área administrativa sem autenticação válida  
*Regra de origem: R30*  
**Dado** que não possuo sessão administrativa ativa  
**Quando** eu tento acessar qualquer recurso da área administrativa  
**Então** o acesso deve ser bloqueado e eu devo ser direcionado para a autenticação

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R30 | Autenticar usuários administrativos ativos; Impedir autenticação com credenciais inválidas ou usuário inativo; Bloquear acesso à área administrativa sem autenticação válida |
| R31 | Autenticar usuários administrativos ativos |
| R32 | Impedir autenticação com credenciais inválidas ou usuário inativo |
| R33 | Encerrar sessão administrativa |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P10 | **Dúvida:** Qual é o tempo de expiração da sessão administrativa? | Necessário para especificar e testar expiração de sessão com precisão. | R30 | DEV e Produto |
