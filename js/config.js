/* ============================================================
   RIO TURISMO — Configurações editáveis
   Altere aqui número de WhatsApp, preços e locais.
   ============================================================ */
window.RIO_CONFIG = {
  // Número no formato internacional, só dígitos: 55 + DDD + número
  whatsapp: "5521999999999",

  empresa: {
    nome: "RIO TURISMO",
    email: "contato@rioturismo.com.br",
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    cidade: "Rio de Janeiro, RJ"
  },

  /*
   * Locais disponíveis como ORIGEM e como DESTINO.
   * hub: true = aeroporto. Toda viagem tem o aeroporto em uma das pontas
   * (ida: aeroporto → cidade, volta: cidade → aeroporto).
   * O preço por pessoa é o da cidade, nos dois sentidos.
   */
  locais: [
    { id: "gig",      nome: "Aeroporto Internacional do Galeão (GIG)", curto: "Aeroporto do Galeão", hub: true },
    { id: "buzios",   nome: "Búzios",          curto: "Búzios",          preco: 140 },
    { id: "arraial",  nome: "Arraial do Cabo", curto: "Arraial do Cabo", preco: 160 },
    { id: "cabofrio", nome: "Cabo Frio",       curto: "Cabo Frio",       preco: 160 }
  ],

  maxPassageiros: 15
};
