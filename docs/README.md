# Documentação de QA — Aurora Bay Hotel & Spa

## Arquitetura da Automação
- [Arquitetura da Suíte](arquitetura.md)

## Especificações em Gherkin por Módulo
- [Área Pública (Clientes)](public/README.md) — 7 funcionalidades
- [Área Administrativa](admin/README.md) — 5 funcionalidades

## Defeitos conhecidos monitorados pelos cenários
- **BUG-01 (`RN-PAY-08`):** divergência de R$ 100,00 no pagamento parcelado em 11x no cartão de crédito — coberto em [Pagamento Simulado](public/pagamento-simulado.md).
- **BUG-02 (`RN-DISP-04`):** rejeição indevida de 2 hóspedes na Suíte Romântica com Hidromassagem — coberto em [Detalhes do Quarto](public/detalhes-do-quarto.md).
