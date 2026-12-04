# Fase 2 — Plano de cuidados pelo profissional

## O que será construído

1. **Prontuário do paciente**
   - Cada paciente da lista terá acesso a uma página própria com as abas “Resumo” e “Plano de cuidados”.
   - O profissional poderá informar a data da alta, criar o plano e consultar itens ativos e encerrados.

2. **Itens prescritos e horários**
   - Adicionar, editar, duplicar e encerrar medicamentos, curativos, retornos, exames e outros cuidados.
   - Formulário adaptado ao tipo, com dose/via, local/material, instruções, sinais de alerta, período ou uso contínuo.
   - Vários horários fixos ou intervalo em horas, dias da semana e fuso de São Paulo.
   - Resumo completo antes de salvar e aviso fixo de que o app não sugere doses.
   - Horários removidos serão desativados, preservando o histórico dos registros futuros.

3. **Modelos por tipo de alta**
   - Nova área para o hospital criar e editar modelos e seus itens.
   - No plano do paciente, o botão “Aplicar modelo” calculará as datas a partir da alta e copiará os itens para edição posterior.

4. **Convite vinculado à alta**
   - O convite poderá incluir data da alta e modelo de plano.
   - Quando o paciente concluir o cadastro, o plano e os itens do modelo serão criados automaticamente e o convite ficará ligado ao plano.

## Detalhes técnicos

- Ajustes aditivos no banco: vínculo do convite com alta/modelo/plano e desativação segura de horários.
- Nova regra permitindo somente ao administrador do próprio hospital desativar horários; demais isolamentos permanecem.
- Novas páginas e componentes em React, reutilizando os estilos e componentes atuais.
- A função de resgate do convite criará o plano somente após o vínculo do paciente ao hospital.
- Testes para cálculo de datas dos modelos, uso contínuo e comportamento dos horários.

## Validação

- Executar os testes automatizados e conferir a compilação.
- Testar com sua conta real: abrir um paciente, criar/editar/duplicar/encerrar um cuidado e aplicar um modelo.
- Validar o convite sem expor senhas nem criar credenciais fixas; informar separadamente qualquer etapa que não puder ser exercitada.
