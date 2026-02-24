export const locationData = {
  "Douala": {
    "Douala I": ["Akwa", "Bonanjo", "Bonaberi"],
    "Douala II": ["Ndokoti", "New Bell", "Deido"],
    "Douala III": ["Bepanda", "Ndogbong", "Makepe"],
    "Douala IV": ["Bonassama", "Logpom", "Nyala"],
    "Douala V": ["Kotto", "Ngodi", "Bassa"]
  },
  "Yaoundé": {
    "Yaoundé I": ["Nlongkak", "Bastos", "Tsinga"],
    "Yaoundé II": ["Tsinga", "Emana", "Nkolbisson"],
    "Yaoundé III": ["Efoulan", "Melen", "Nkoldongo"],
    "Yaoundé IV": ["Kondengui", "Ekounou", "Nkomo"],
    "Yaoundé V": ["Essos", "Ngousso", "Emombo"],
    "Yaoundé VI": ["Biyem-Assi", "Messassi", "Nkolmesseng"],
    "Yaoundé VII": ["Nkolbisson", "Oyomabang", "Etoug-Ebe"]
  },
  "Bamenda": {
    "Bamenda I": ["City Centre", "Commercial Avenue", "Ntarinkon"],
    "Bamenda II": ["Mankon", "Nkwen", "Bambili"],
    "Bamenda III": ["Nkwen", "Bambili", "Bambui"]
  },
  "Bafoussam": {
    "Bafoussam Centre": ["Quartier Administratif", "Marché A", "Tamdja"],
    "Bafoussam Nord": ["Djeleng", "Famla", "Kouogouo"],
    "Bafoussam Sud": ["Ndiandam", "Koptchou", "Tomdjo"]
  },
  "Garoua": {
    "Garoua Centre": ["Bello", "Poumpoumré", "Yelwa"],
    "Garoua Nord": ["Demsa", "Kollere", "Ouro Kessoum"],
    "Garoua Sud": ["Roumdé Adjia", "Baibokoum", "Djamboutou"]
  },
  "Limbe": {
    "Limbe I": ["Down Beach", "Mile 1", "Half Mile"],
    "Limbe II": ["Mile 2", "Bolifamba", "Botaland"],
    "Limbe III": ["Mile 4", "Batoke", "Idenau"]
  },
  "Buea": {
    "Buea Centre": ["Bokwaongo", "Molyko", "Great Soppo"],
    "Buea Rural": ["Tole", "Muea", "Buea Town"]
  }
};

export const getCities = () => Object.keys(locationData);

export const getTowns = (city) => {
  if (!city || !locationData[city]) return [];
  return Object.keys(locationData[city]);
};

export const getQuarters = (city, town) => {
  if (!city || !town || !locationData[city] || !locationData[city][town]) return [];
  return locationData[city][town];
};