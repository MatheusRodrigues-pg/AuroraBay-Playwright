# Especificação: Catálogo de Quartos

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-01` a `RN-DISP-05`, `RN-RES-05C`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R1 | Um quarto não pode ter duas reservas confirmadas com períodos sobrepostos. | Explícita | |
| R4 | A quantidade de hóspedes filtrada exige quartos com capacidade igual ou superior. | Explícita | |
| R5 | Quartos inativos não aparecem no catálogo público. | Explícita | |
| R6 | Pesquisas por texto ignoram acentos e diferenças entre maiúsculas e minúsculas. | Explícita | |
| R7 | Na filtragem por faixa de preço, o preço mínimo não pode ser maior que o preço máximo. | Explícita | |
| R9 | O catálogo permite combinar filtros (texto, datas, hóspedes, categoria, faixa de preço, comodidades, somente disponíveis), ordenar resultados e limpar filtros sob demanda. | Explícita | Critério de indicador de carregamento a validar (ver P13). |

---

**Funcionalidade:** Exploração e filtragem do catálogo de quartos  
**Como** cliente, **eu quero** pesquisar, filtrar e ordenar os quartos ativos do hotel, **para que** eu escolha a acomodação ideal para minha estadia.

## Caminho principal

**Cenário:** Pesquisar quartos ignorando acentos e maiúsculas ou minúsculas  
*Regra de origem: R6*  
**Dado** que existe um quarto ativo chamado "Suíte Romântica com Hidromassagem"  
**Quando** eu pesquiso no catálogo pelo termo "suite romantica"  
**Então** o quarto "Suíte Romântica com Hidromassagem" deve ser exibido nos resultados

**Cenário:** Filtrar quartos por comodidade, capacidade e disponibilidade no período  
*Regra de origem: R1, R4, R9*  
**Dado** que o hotel possui quartos ativos com diferentes capacidades e comodidades  
**E** um quarto compatível já possui uma reserva confirmada para o período desejado  
**Quando** eu filtro o catálogo pela comodidade desejada, pela quantidade de hóspedes, pelo período e marco para exibir somente quartos disponíveis  
**Então** apenas os quartos ativos que possuem a comodidade, comportam os hóspedes e estão livres no período devem ser exibidos

**Cenário:** Limpar filtros quando nenhuma acomodação atender aos critérios  
*Regra de origem: R9*  
**Dado** que o catálogo está filtrado por uma combinação sem quartos correspondentes  
**Quando** eu limpo os filtros aplicados  
**Então** todos os quartos ativos do hotel devem voltar a ser exibidos

## Exceções e casos limite

**Cenário:** Ocultar quartos inativos do catálogo público  
*Regra de origem: R5*  
**Dado** que existe um quarto desativado chamado "Standard Econômico"  
**Quando** eu acesso o catálogo público de quartos  
**Então** o quarto "Standard Econômico" não deve aparecer na listagem

**Cenário:** Rejeitar filtro de faixa de preço inconsistente  
*Regra de origem: R7*  
**Quando** eu filtro o catálogo com preço mínimo de R$ 1.000 e preço máximo de R$ 500  
**Então** eu devo ser informado de que a faixa de preço é inválida

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R1 | Filtrar quartos por comodidade, capacidade e disponibilidade no período |
| R4 | Filtrar quartos por comodidade, capacidade e disponibilidade no período |
| R5 | Ocultar quartos inativos do catálogo público |
| R6 | Pesquisar quartos ignorando acentos e maiúsculas ou minúsculas |
| R7 | Rejeitar filtro de faixa de preço inconsistente |
| R9 | Filtrar quartos por comodidade, capacidade e disponibilidade no período; Limpar filtros quando nenhuma acomodação atender aos critérios |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P13 | **Critério não testável:** O comportamento observável proposto para o indicador de carregamento do catálogo (spinner único na listagem, sem travar filtros, visível por pelo menos 500 ms) representa o esperado? | Torna o critério de UX objetivamente verificável. | R9 | Produto e QA |
