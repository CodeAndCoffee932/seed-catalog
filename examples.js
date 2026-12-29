/* Example photos for each type, from Wikimedia Commons, made smaller for the app.
   Each photo stays under its own license; keep the credits with them. */
const EXAMPLES = {
  Bean: [
    {"file": "bean-1.jpg", "label": "On the plant", "artist": "Klaurson", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:GreenbeanFrance.jpg"},
    {"file": "bean-2.jpg", "label": "Harvested", "artist": "Klaurson", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Signal-2023-08-05-204959_003.jpg"},
  ],
  Beet: [
    {"file": "beet-1.jpg", "label": "Roots with their leaves", "artist": "Evan-Amos", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "page": "https://commons.wikimedia.org/wiki/File:Beets-Bundle.jpg"},
    {"file": "beet-2.jpg", "label": "Harvested", "artist": "Iwai-Dialax", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "page": "https://commons.wikimedia.org/wiki/File:A_basket_of_Beetroot.jpg"},
  ],
  Broccoli: [
    {"file": "broccoli-1.jpg", "label": "On the plant", "artist": "Ping an Chang", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:%E5%B7%A8%E7%84%A1%E9%9C%B8%E9%9D%92%E8%8A%B1%E8%8F%9C_20191121171730.jpg"},
    {"file": "broccoli-2.jpg", "label": "Harvested", "artist": "পাপৰি বৰা", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Broccoli_3.jpg"},
  ],
  Cabbage: [
    {"file": "cabbage-1.jpg", "label": "On the plant", "artist": "Kondah", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Chou_1.jpg"},
    {"file": "cabbage-2.jpg", "label": "Harvested", "artist": "NaJina McEnany", "license": "CC BY-SA 2.5", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.5", "page": "https://commons.wikimedia.org/wiki/File:Cabbages_Green_and_Purple_2120px.jpg"},
  ],
  Carrot: [
    {"file": "carrot-1.jpg", "label": "Roots with their leaves", "artist": "Evan-Amos", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:Vegetable-Carrot-Bundle-wStalks.jpg"},
    {"file": "carrot-2.jpg", "label": "Harvested", "artist": "domdomegg", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "page": "https://commons.wikimedia.org/wiki/File:Carrots_at_Ljubljana_Central_Market.JPG"},
  ],
  Corn: [
    {"file": "corn-1.jpg", "label": "Growing", "artist": "Royalbroil", "license": "CC BY-SA 2.5", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.5", "page": "https://commons.wikimedia.org/wiki/File:MatureSweetCorn.jpg"},
    {"file": "corn-2.jpg", "label": "Harvested", "artist": "wstoakLL", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:VegCorn.jpg"},
  ],
  Cucumber: [
    {"file": "cucumber-1.jpg", "label": "On the plant", "artist": "Stephen Ausmus, USDA ARS", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:ARS_cucumber.jpg"},
    {"file": "cucumber-2.jpg", "label": "Harvested", "artist": "Muu-karhu", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Kurkkuja.jpg"},
  ],
  Eggplant: [
    {"file": "eggplant-1.jpg", "label": "On the plant", "artist": "Azreey", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:An_aubergine-eggplant-brinjal_plant_with_a_hanging_fruit..jpg"},
    {"file": "eggplant-2.jpg", "label": "Young fruit", "artist": "Billjones94", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:An_eggplant_fruit_developing_on_the_plant_in_Howrah_district_of_West_Bengal,_India.jpg"},
  ],
  Kale: [
    {"file": "kale-1.jpg", "label": "Growing", "artist": "Rasbak", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Boerenkool.jpg"},
    {"file": "kale-2.jpg", "label": "Harvested", "artist": "Evan-Amos", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "page": "https://commons.wikimedia.org/wiki/File:Kale-Bundle.jpg"},
  ],
  Lettuce: [
    {"file": "lettuce-1.jpg", "label": "Growing", "artist": "Geo Lightspeed7", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Buttercrunch_butterhead_lettuce.jpg"},
    {"file": "lettuce-2.jpg", "label": "Harvested", "artist": "Rainer Zenz", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Romaine_lettuce.jpg"},
  ],
  Melon: [
    {"file": "melon-1.jpg", "label": "On the plant", "artist": "Rasbak", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Meloen_vrucht_met_bloem.jpg"},
    {"file": "melon-2.jpg", "label": "Harvested", "artist": "Scott Bauer, USDA ARS", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:Cucumis_melo_var._reticulatus_(photo_by_Scott_Bauer).jpg"},
  ],
  Okra: [
    {"file": "okra-1.jpg", "label": "On the plant", "artist": "Earth100", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "page": "https://commons.wikimedia.org/wiki/File:Hong_Kong_Okra_Aug_25_2012.JPG"},
    {"file": "okra-2.jpg", "label": "Harvested", "artist": "Geo Lightspeed7", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Oklahoma-grown_okra.jpg"},
  ],
  Onion: [
    {"file": "onion-1.jpg", "label": "Growing", "artist": "Stephen Ausmus, USDA ARS", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:ARS_red_onion.jpg"},
    {"file": "onion-2.jpg", "label": "Harvested", "artist": "Colin", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "page": "https://commons.wikimedia.org/wiki/File:Mixed_onions.jpg"},
  ],
  Pea: [
    {"file": "pea-1.jpg", "label": "On the plant", "artist": "Rasbak", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Doperwt_rijserwt_peulen_Pisum_sativum.jpg"},
    {"file": "pea-2.jpg", "label": "Shelled", "artist": "David Adam Kess", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:(Pisum_sativum),_A_pea_is_a_most_commonly_green.JPG"},
  ],
  Pepper: [
    {"file": "pepper-1.jpg", "label": "On the plant", "artist": "Jeangagnon", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Jardin_de_Jean_-_2024-06-22_-_04.jpg"},
    {"file": "pepper-2.jpg", "label": "Harvested", "artist": "Michelet-密是力", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:Colorful_Bell_Peppers.JPG"},
  ],
  Pumpkin: [
    {"file": "pumpkin-1.jpg", "label": "On the plant", "artist": "Lankiveil", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "page": "https://commons.wikimedia.org/wiki/File:Jarrahdale_Pumpkin_Vine.jpg"},
    {"file": "pumpkin-2.jpg", "label": "Harvested", "artist": "HalfGig", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "page": "https://commons.wikimedia.org/wiki/File:Connecticut_Field_cultivar_of_Cucurbita_pepo.jpg"},
  ],
  Radish: [
    {"file": "radish-1.jpg", "label": "Growing", "artist": "Rasbak", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "page": "https://commons.wikimedia.org/wiki/File:Radijs_planten_(Raphanus_sativus_subsp._sativus).jpg"},
    {"file": "radish-2.jpg", "label": "Harvested", "artist": "Jengod", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:Radish_3371103037_4ab07db0bf_o.jpg"},
  ],
  Spinach: [
    {"file": "spinach-1.jpg", "label": "Growing", "artist": "Victor M. Vicente Selvas", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:Espinac_5nov.JPG"},
  ],
  Squash: [
    {"file": "squash-1.jpg", "label": "On the plant", "artist": "Jamain", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "page": "https://commons.wikimedia.org/wiki/File:Courgette_J1.JPG"},
    {"file": "squash-2.jpg", "label": "Harvested", "artist": "Evan-Amos", "license": "Public domain", "licenseUrl": "", "page": "https://commons.wikimedia.org/wiki/File:Zucchini-Whole.jpg"},
  ],
  Sunflower: [
    {"file": "sunflower-1.jpg", "label": "Growing", "artist": "Silverije", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:Suncokreti_u_Me%C4%91imurju_(2026.).JPG"},
    {"file": "sunflower-2.jpg", "label": "Seed head", "artist": "NasserHalaweh", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "page": "https://commons.wikimedia.org/wiki/File:Asteraceae_Helianthus_annuus._1.jpg"},
  ],
  Tomato: [
    {"file": "tomato-1.jpg", "label": "On the plant", "artist": "AnRo0002", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "page": "https://commons.wikimedia.org/wiki/File:20160903Solanum_lycopersicum1.jpg"},
    {"file": "tomato-2.jpg", "label": "Harvested", "artist": "Emőke Dénes", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "page": "https://commons.wikimedia.org/wiki/File:20160528_Whitstable_-_Solanum_lycopersicum_1.jpg"},
  ],
  Watermelon: [
    {"file": "watermelon-1.jpg", "label": "On the plant", "artist": "Fred Hsu", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "page": "https://commons.wikimedia.org/wiki/File:Taiwan_2009_Tainan_City_Organic_Farm_Watermelon_FRD_7962.jpg"},
  ],
};
