# Quickstart: validação manual da 027-ui-structure

Rode `npm run dev` e abra http://localhost:3000.

## Sincronização entre telas (1.2)
1. Em `/transactions?view=new`, crie uma transação e abra o Dashboard. Os saldos e a tabela do mês devem mostrar a transação sem recarregar a página.
2. Em `/transactions?view=history`, exclua uma transação e volte ao Dashboard. Ela não deve mais aparecer.
3. Edite uma transação no drawer. Deve aparecer "Transação atualizada com sucesso." e o histórico mensal deve se atualizar.
4. Importe um CSV em `/data` e depois abra o histórico e o Dashboard. As linhas importadas devem aparecer nos dois.
5. Em `/transactions?view=recurrences`:
   1. Confirme uma pendência. Ela deve sair da lista, a transação deve aparecer no histórico e os botões devem ficar desabilitados durante o envio.
   2. Cancele uma pendência.
   3. Desative uma recorrência.
   4. Edite uma recorrência.
   Depois de cada ação, a lista e o Dashboard devem se atualizar.
6. Digite rápido na busca. Deve haver uma única consulta, cerca de 200 ms depois da última tecla, e o campo deve continuar responsivo.
7. Mude os filtros de tipo, categoria e período. O resultado deve ser igual ao de antes.
8. Clique em "Limpar dados locais" no Dashboard. O Dashboard e a tela de Transações devem ficar vazios.
9. Abra duas abas. Altere dados na aba B, volte para a aba A e espere cerca de 30 segundos (ou troque de tela). Os dados da aba A devem se atualizar.

## Página de transações dividida (1.3)
10. As visões Transações, Recorrências e Nova Transação devem ter o mesmo visual de antes.
11. O painel de resultados filtrados só deve aparecer depois que você editar um filtro.
12. Os lançamentos temporários de "Nova Transação" devem sumir quando você sair dessa visão.

## Shell no servidor, erros e carregamento (5.1 e 5.2)
13. O Dashboard e `/data` devem ter o mesmo visual de antes, sem avisos de hidratação no console.
14. Mude o seletor de meses e recarregue a página. A escolha deve persistir.
15. Ative o throttling no DevTools e recarregue `/` e `/transactions`. O skeleton deve ter o formato do layout final.
16. Para testar o error boundary, adicione temporariamente `throw new Error("teste")` em `DashboardPanel`. Deve aparecer "Algo deu errado ao carregar esta tela.", e "Tentar novamente" deve funcionar. Remova o throw depois.
17. Com o armazenamento bloqueado (navegador em modo restrito), o erro deve aparecer na hora, sem cerca de 7 segundos de "Carregando...".
