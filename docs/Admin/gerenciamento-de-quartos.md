# Especificação: Gerenciamento de Quartos

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-05`, `RN-ADM-01`, `RN-ADM-02`, `RN-ADM-04`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R5 | Quartos ativos aparecem no catálogo público; desativar um quarto o remove do catálogo público e impede novas reservas. | Explícita | |
| R31 | Apenas o Administrador pode criar, editar, ativar/desativar ou excluir quartos; Recepcionista não tem permissão. | Explícita | |
| R35 | Cadastro e edição exigem nome (3 a 120 caracteres) único, categoria válida, diária > 0, capacidade 1 a 10, área > 0, descrição curta >= 10 caracteres, descrição completa >= 20 caracteres e URLs de imagens válidas. | Explícita | Categorias válidas e quantidade de imagens a confirmar (ver P3 e P4). |
| R36 | Quartos com reservas vinculadas não podem ser excluídos e devem ser desativados; quartos sem reservas podem ser excluídos. | Explícita | |
| R38 | Excluir a única reserva pendente ou cancelada vinculada a um quarto libera esse quarto para exclusão posterior. | Derivável | Hipótese a validar (ver P14). |

---

**Funcionalidade:** Gerenciamento de quartos do hotel  
**Como** Administrador do hotel, **eu quero** cadastrar, editar, ativar, desativar e excluir quartos, **para que** o catálogo público reflita sempre a oferta real do hotel.

## Caminho principal

**Cenário:** Cadastrar novo quarto ativo e disponibilizá-lo no catálogo público  
*Regra de origem: R5, R35*  
**Dado** que o Administrador está autenticado  
**Quando** o Administrador cadastra um novo quarto ativo com todos os dados obrigatórios válidos e comodidades associadas  
**Então** o quarto deve ser salvo na gestão administrativa  
**E** deve ficar visível no catálogo público com suas comodidades

**Cenário:** Desativar quarto existente removendo-o do catálogo público  
*Regra de origem: R5*  
**Dado** que o Administrador está autenticado  
**E** existe um quarto ativo listado no catálogo público  
**Quando** o Administrador desativa esse quarto  
**Então** o quarto deve deixar de aparecer no catálogo público  
**E** não deve aceitar novas reservas

**Cenário:** Excluir quarto sem reservas vinculadas  
*Regra de origem: R36*  
**Dado** que o Administrador está autenticado  
**E** existe um quarto sem nenhuma reserva vinculada  
**Quando** o Administrador exclui esse quarto  
**Então** o quarto deve ser removido permanentemente do sistema

## Exceções e casos limite

**Cenário:** Impedir exclusão de quarto com reservas vinculadas  
*Regra de origem: R36*  
**Dado** que o Administrador está autenticado  
**E** existe um quarto que possui ao menos uma reserva vinculada  
**Quando** o Administrador tenta excluir esse quarto  
**Então** a exclusão deve ser impedida com orientação de que o quarto deve ser desativado  
**E** o quarto deve permanecer cadastrado

**Cenário:** Impedir cadastro de quarto com nome ou identificador duplicado  
*Regra de origem: R35*  
**Dado** que o Administrador está autenticado  
**E** já existe um quarto cadastrado com o nome "Suíte Vista Lago"  
**Quando** o Administrador tenta cadastrar outro quarto com o mesmo nome  
**Então** o cadastro deve ser recusado por duplicidade

**Esquema do Cenário:** Validar limites dos campos no cadastro de quarto  
*Regra de origem: R35*  
**Dado** que o Administrador está autenticado  
**Quando** o Administrador tenta cadastrar um quarto com <dado_invalido>  
**Então** o quarto não deve ser salvo  
**E** o erro de validação correspondente deve ser informado

**Exemplos:**

| dado_invalido |
|---|
| diária igual a zero |
| capacidade igual a 0 hóspedes |
| capacidade igual a 11 hóspedes |
| área igual a zero |
| descrição curta com menos de 10 caracteres |
| descrição completa com menos de 20 caracteres |

**Cenário:** Impedir Recepcionista de gerenciar quartos  
*Regra de origem: R31*  
**Dado** que o Recepcionista está autenticado  
**Quando** o Recepcionista tenta criar, editar ou excluir um quarto  
**Então** a operação deve ser negada por falta de permissão

## Cenários baseados em hipótese

**Cenário:** Permitir excluir quarto após remover a única reserva pendente ou cancelada vinculada  
*Regra de origem: R38*  
*Hipótese a validar: excluída a única reserva vinculada ao quarto, deixa de existir vínculo que impeça a exclusão do quarto*  
**Dado** que o Administrador está autenticado  
**E** um quarto cuja única reserva cancelada já foi excluída não possui mais reservas vinculadas  
**Quando** o Administrador exclui o quarto  
**Então** o quarto deve ser removido permanentemente do sistema

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R5 | Cadastrar novo quarto ativo e disponibilizá-lo no catálogo público; Desativar quarto existente removendo-o do catálogo público |
| R31 | Impedir Recepcionista de gerenciar quartos |
| R35 | Cadastrar novo quarto ativo e disponibilizá-lo no catálogo público; Impedir cadastro de quarto com nome ou identificador duplicado; Validar limites dos campos no cadastro de quarto |
| R36 | Excluir quarto sem reservas vinculadas; Impedir exclusão de quarto com reservas vinculadas |
| R38 | Permitir excluir quarto após remover a única reserva pendente ou cancelada vinculada (hipótese) |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P3 | **Dúvida:** Qual é a lista fechada de categorias válidas para cadastro de quartos? | Necessária para testar classes válidas e inválidas no cadastro de quartos. | R35 | Produto |
| P4 | **Contradição:** O catálogo descreve "3 imagens consistentes por quarto", mas o exemplo de cadastro envia apenas 1 imagem. Existe quantidade mínima ou máxima obrigatória de imagens por quarto? | Define regra de validação no cadastro e edição de quartos. | R35 | Produto e DEV |
| P14 | **Hipótese:** Após excluir a única reserva pendente ou cancelada vinculada a um quarto, o Administrador pode excluir esse quarto (R38). Confere? | Valida o cenário baseado em hipótese. | R36, R38 | Produto e DEV |
