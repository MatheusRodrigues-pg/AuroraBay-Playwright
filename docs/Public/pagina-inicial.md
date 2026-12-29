# Especificação: Página Inicial e Busca Rápida

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-05`, `RN-RES-01`, `RN-RES-02`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R5 | Quartos inativos não aparecem nos destaques da página inicial. | Explícita | |
| R8 | A página inicial exibe quartos ativos em destaque e permite busca rápida por período e hóspedes direcionando ao catálogo filtrado; sem quartos ativos, a página não quebra. | Explícita | |
| R10 | A data de check-in deve ser igual ou posterior à data atual do hotel (fuso horário do hotel, padrão `America/Sao_Paulo`). | Explícita | |
| R11 | A data de check-out deve ser posterior à data de check-in (estadia mínima de 1 noite). | Explícita | |

---

**Funcionalidade:** Busca rápida de acomodações na página inicial  
**Como** cliente do Aurora Bay Hotel & Spa, **eu quero** informar o período da estadia e a quantidade de hóspedes logo na página inicial, **para que** eu encontre rapidamente quartos compatíveis no catálogo.

## Caminho principal

**Cenário:** Buscar quartos com período válido a partir da página inicial  
*Regra de origem: R8, R10, R11*  
**Dado** que existem quartos ativos disponíveis no hotel  
**Quando** eu realizo uma busca rápida para um período futuro válido e 2 hóspedes  
**Então** eu devo ser direcionado ao catálogo de quartos já filtrado pelo período e pela quantidade de hóspedes informados

## Exceções e casos limite

**Esquema do Cenário:** Impedir busca rápida com datas inválidas  
*Regra de origem: R10, R11*  
**Quando** eu tento realizar uma busca rápida com check-in <check_in> e check-out <check_out>  
**Então** eu devo ser informado de que o período informado é inválido  
**E** devo permanecer na página inicial sem consultar o catálogo

**Exemplos:**

| check_in | check_out |
|---|---|
| ontem | amanhã |
| daqui a 5 dias | daqui a 5 dias |
| daqui a 6 dias | daqui a 5 dias |

**Cenário:** Exibir página inicial quando não houver quartos ativos  
*Regra de origem: R5, R8*  
**Dado** que todos os quartos do hotel estão desativados  
**Quando** eu acesso a página inicial  
**Então** a seção de quartos em destaque não deve exibir nenhum quarto  
**E** a página inicial deve permanecer acessível normalmente

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R5 | Exibir página inicial quando não houver quartos ativos |
| R8 | Buscar quartos com período válido a partir da página inicial; Exibir página inicial quando não houver quartos ativos |
| R10 | Buscar quartos com período válido a partir da página inicial; Impedir busca rápida com datas inválidas |
| R11 | Buscar quartos com período válido a partir da página inicial; Impedir busca rápida com datas inválidas |
