/* ============================================================
   RIO TURISMO — Configurações editáveis
   Altere aqui número de WhatsApp, preços e destinos.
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

  origens: [
    { id: "gig", nome: "Aeroporto Internacional do Galeão (GIG)" }
  ],

  destinos: [
    { id: "buzios",  nome: "Búzios",          preco: 140 },
    { id: "arraial", nome: "Arraial do Cabo", preco: 160 },
    { id: "cabofrio", nome: "Cabo Frio",      preco: 160 }
  ],

  maxPassageiros: 15
};
