# Maiver’s Pizzaria — prévia do site

**Versão:** `v0.2.0-preview`


Prévia responsiva do site institucional da Maiver’s Pizzaria, em Saquarema, RJ. O projeto apresenta a marca, o cardápio, avaliações, localização e canais de pedido.

## Recursos

- Página inicial com animações e layout responsivo.
- Seleção de sabores e tamanhos para pizzas e combos sem sair da prévia.
- Carrinho local com quantidades, subtotal e pedido preparado para confirmação pelo WhatsApp.
- Filtros e busca no cardápio.
- Atalhos para WhatsApp, Instagram e localização.

## Tecnologias

HTML, CSS e JavaScript sem etapa de build ou dependências de instalação.

## Abrir localmente

Abra `index.html` no navegador ou inicie um servidor estático na pasta do projeto:

```bash
python -m http.server 8080
```

Acesse `http://localhost:8080`.

## Publicar na Vercel

1. Importe este repositório no painel da Vercel.
2. Selecione **Other** como framework.
3. Deixe o comando de build vazio e defina `.` como diretório de saída.
4. Clique em **Deploy**.

## Links oficiais

- [Cardápio online](https://menu.brendi.com.br/maivers-pizzaria-delivery)
- [Instagram](https://www.instagram.com/maiverspizzaria/)

O carrinho é uma prévia funcional: ele prepara a mensagem do pedido no WhatsApp, onde a pizzaria confirma disponibilidade, entrega e valor final.

