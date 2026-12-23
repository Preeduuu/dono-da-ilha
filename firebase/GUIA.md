# Online pelo Firebase

Com o Firebase, o modo online funciona em qualquer hospedagem, inclusive no GitHub Pages, sem servidor para ligar e sem cartão de crédito.

## Ligar

1. Entre em [console.firebase.google.com](https://console.firebase.google.com) e crie um projeto. O Google Analytics não é necessário.
2. Em **Authentication > Sign-in method**, ative **Anônimo**. O jogo usa isso para cada aparelho mexer só no próprio lugar da sala; ninguém precisa criar conta.
3. Em **Realtime Database**, crie o banco e escolha o **modo bloqueado**.
4. Na aba **Regras** do banco, apague o que estiver lá, cole o conteúdo de `database.rules.json` e publique.
5. Em **Configurações do projeto > Seus apps**, adicione um app da Web. O Firebase mostra um bloco `firebaseConfig = { ... }`.
6. Em `js/online/firebase-config.js`, troque `null` por esse `{ ... }`. Confira se há uma linha `databaseURL`; se faltar, copie o endereço que aparece no topo do Realtime Database.

Esses dados podem ficar públicos no GitHub. Quem protege as salas são as regras do passo 4, então não pule esse passo.

## Limites do plano grátis (Spark)

- 100 aparelhos no online ao mesmo tempo. Quem joga contra bots não conta.
- 360 MB de dados por dia no banco.

Passou disso, as salas param de aceitar gente até liberar vaga ou virar o dia. O plano pago cobra pelo uso.

## Hospedar no Firebase também

O `firebase.json` já está pronto. Depois de rodar `postar/MONTAR.bat`:

```
npx firebase-tools login
npx firebase-tools use ID-DO-PROJETO
npx firebase-tools deploy --only hosting,database
```

## O que é bom saber

- Quem tem o código entra na sala. São mais de 330 mil códigos, mas não é uma senha.
- As missões secretas vão criptografadas para o dono.
- Quem fecha o jogo ou perde a internet some da sala, e os dados dele são apagados.
