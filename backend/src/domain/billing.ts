/**
 * Pagamento simulado, com o mesmo caminho do Stripe: abrir, pagar, às vezes confirmar no banco.
 * São os cartões de teste que o Stripe publica. A pessoa escolhe um deles e nunca digita um número,
 * para ninguém pôr um cartão verdadeiro aqui.
 */
export const testCards = {
  aprovado: { number: "4242 4242 4242 4242", result: "O banco aprova na hora." },
  confirmar: { number: "4000 0025 0000 3155", result: "O banco pede uma confirmação antes." },
  recusado: { number: "4000 0000 0000 0002", result: "O banco recusa." },
} as const;

export type TestCard = keyof typeof testCards;

export const lastDigits = (card: TestCard) => testCards[card].number.slice(-4);
