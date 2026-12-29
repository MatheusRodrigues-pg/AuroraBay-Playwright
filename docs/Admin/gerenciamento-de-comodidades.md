# Especificação: Gerenciamento de Comodidades

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-ADM-01`, `RN-ADM-02`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R31 | Apenas o Administrador pode criar, editar ou excluir comodidades; Recepcionista não tem permissão. | Explícita | |
| R37 | Comodidades exigem nome obrigatório (2 a 80 caracteres) e único (sem diferenciar maiúsculas/minúsculas), podem ser associadas a múltiplos quartos e sua exclusão remove apenas as associações, mantendo os quartos intactos. | Explícita | Limite máximo de descrição/ícone a confirmar (ver P11). |

---

**Funcionalidade:** Gerenciamento de comodidades  
**Como** Administrador do hotel, **eu quero** cadastrar, editar, associar e excluir comodidades, **para que** os clientes consigam filtrar quartos pelos diferenciais oferecidos.

## Caminho principal

**Cenário:** Cadastrar comodidade associada a quartos e disponibilizá-la no catálogo público  
*Regra de origem: R37*  
**Dado** que o Administrador está autenticado  
**Quando** o Administrador cadastra uma nova comodidade com nome válido e a associa a dois quartos ativos  
**Então** a comodidade deve exibir 2 quartos associados na gestão administrativa  
**E** deve ficar disponível como opção de filtro no catálogo público

**Cenário:** Excluir comodidade preservando os quartos associados  
*Regra de origem: R37*  
**Dado** que o Administrador está autenticado  
**E** existe uma comodidade associada a quartos cadastrados  
**Quando** o Administrador exclui essa comodidade  
**Então** a comodidade e suas associações devem ser removidas  
**E** os quartos anteriormente associados devem permanecer cadastrados normalmente

## Exceções e casos limite

**Cenário:** Impedir cadastro de comodidade com nome duplicado ignorando maiúsculas e minúsculas  
*Regra de origem: R37*  
**Dado** que o Administrador está autenticado  
**E** já existe uma comodidade chamada "Hidromassagem"  
**Quando** o Administrador tenta cadastrar uma comodidade chamada "hidromassagem"  
**Então** o cadastro deve ser recusado por duplicidade

**Cenário:** Impedir cadastro de comodidade com nome muito curto  
*Regra de origem: R37*  
**Dado** que o Administrador está autenticado  
**Quando** o Administrador tenta cadastrar uma comodidade com nome de apenas 1 caractere  
**Então** o cadastro deve ser recusado informando erro de validação

**Cenário:** Impedir Recepcionista de gerenciar comodidades  
*Regra de origem: R31*  
**Dado** que o Recepcionista está autenticado  
**Quando** o Recepcionista tenta criar, editar ou excluir uma comodidade  
**Então** a operação deve ser negada por falta de permissão

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R31 | Impedir Recepcionista de gerenciar comodidades |
| R37 | Cadastrar comodidade associada a quartos e disponibilizá-la no catálogo público; Excluir comodidade preservando os quartos associados; Impedir cadastro de comodidade com nome duplicado ignorando maiúsculas e minúsculas; Impedir cadastro de comodidade com nome muito curto |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P11 | **Dúvida:** Existe limite máximo de caracteres para descrição e ícone de comodidades? | Define valores-limite de entrada nesses campos opcionais. | R37 | Produto e DEV |
