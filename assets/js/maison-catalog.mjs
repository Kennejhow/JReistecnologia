export const maisonServices = [{"id":"corte","name":"Corte feminino","category":"Cabelos","price":90,"minutes":45},{"id":"escova","name":"Escova e finalização","category":"Cabelos","price":65,"minutes":45},{"id":"hidra","name":"Hidratação capilar","category":"Cuidados e bem-estar","price":120,"minutes":60},{"id":"cor","name":"Coloração","category":"Cabelos","price":180,"minutes":120},{"id":"mechas","name":"Mechas e iluminação","category":"Cabelos","price":350,"minutes":180},{"id":"mani","name":"Manicure e pedicure","category":"Unhas","price":65,"minutes":60},{"id":"along","name":"Alongamento de unhas","category":"Unhas","price":150,"minutes":120},{"id":"sob","name":"Design de sobrancelhas","category":"Sobrancelhas","price":45,"minutes":30},{"id":"make","name":"Maquiagem profissional","category":"Maquiagem","price":150,"minutes":60},{"id":"pente","name":"Penteado para eventos","category":"Cabelos","price":180,"minutes":90},{"id":"spa","name":"Spa dos pés","category":"Cuidados e bem-estar","price":85,"minutes":45},{"id":"premium","name":"Tratamento capilar premium","category":"Cuidados e bem-estar","price":190,"minutes":90}];
export const maisonPackages = [{"id":"essence","name":"Essence","price":145},{"id":"ritual","name":"Belle Ritual","price":175},{"id":"maison","name":"Maison Experience","price":249}];

export const priceLabel = amount => "a partir de R$ "+amount.toLocaleString("pt-BR");
export const serviceSummary = maisonServices.map(x=>x.name).join(", ");
export const priceSummary = maisonServices.map(x=>x.name+" ("+priceLabel(x.price)+")").join("; ");
const plain=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const patterns=[
 ["premium",/tratamento capilar premium|tratamento premium/],["hidra",/hidratac|hidratar/],["mechas",/mech|iluminacao|luzes/],["cor",/colorac|tingir|tintura/],["along",/alongamento.*unha|unha.*alongamento/],["mani",/manicure|pedicure/],["sob",/sobrancelha/],["make",/maquiagem|make\b/],["pente",/penteado/],["spa",/spa (?:dos |de )?pes/],["escova",/escova|finalizac/],["corte",/corte|cortar/]
];
export function maisonServiceId(text){
 const v=plain(text);
 if(/\b(?:barba|barbear|barbearia|corte masculino)\b/.test(v))return "";
 const p=patterns.find(([,r])=>r.test(v));return p?.[0]||"";
}
export function maisonService(text){return maisonServices.find(s=>s.id===maisonServiceId(text));}
