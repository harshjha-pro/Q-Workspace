/**
 * Emergency contacts shown in News → Civic → Emergency contacts.
 * `tel` entries are public national / Rajasthan helpline numbers. Entries marked `demo` are
 * sample local contacts with NO phone number: they open an in-app help request instead, so
 * no one is routed to an unverified number. Replace them with verified local contacts.
 */
export type HelplineGroup = 'emergency' | 'women-children' | 'health' | 'utilities' | 'complaints' | 'local';

export interface Helpline {
  id: string;
  name: string;
  nameHi: string;
  tel?: string;
  description: string;
  hours: string;
  group: HelplineGroup;
  icon: string;
  demo?: boolean;
}

export const HELPLINE_GROUPS: { id: HelplineGroup; label: string }[] = [
  { id: 'emergency', label: 'Emergency' },
  { id: 'women-children', label: 'Women, children & elders' },
  { id: 'health', label: 'Health' },
  { id: 'utilities', label: 'Power, gas, roads & disasters' },
  { id: 'complaints', label: 'Cyber & complaints' },
  { id: 'local', label: 'Local help in Bhilwara (demo)' }
];

export const HELPLINES: Helpline[] = [
  { id: 'erss', name: 'All emergencies', nameHi: 'सभी आपात स्थितियाँ', tel: '112', description: 'Police, fire and ambulance — one number, works from any phone.', hours: '24×7', group: 'emergency', icon: 'Siren' },
  { id: 'police', name: 'Police', nameHi: 'पुलिस', tel: '100', description: 'Crime, threats, accidents and law-and-order help.', hours: '24×7', group: 'emergency', icon: 'Shield' },
  { id: 'fire', name: 'Fire brigade', nameHi: 'अग्निशमन', tel: '101', description: 'Fire, building collapse and rescue.', hours: '24×7', group: 'emergency', icon: 'Flame' },
  { id: 'ambulance', name: 'Ambulance', nameHi: 'एम्बुलेंस', tel: '108', description: 'Free emergency ambulance for accidents and medical emergencies.', hours: '24×7', group: 'emergency', icon: 'Ambulance' },

  { id: 'women', name: 'Women helpline', nameHi: 'महिला हेल्पलाइन', tel: '1091', description: 'Harassment, violence or feeling unsafe.', hours: '24×7', group: 'women-children', icon: 'ShieldCheck' },
  { id: 'child', name: 'Childline', nameHi: 'चाइल्डलाइन', tel: '1098', description: 'Children in danger, abuse, child labour or lost children.', hours: '24×7', group: 'women-children', icon: 'Baby' },
  { id: 'elder', name: 'Elderline', nameHi: 'वरिष्ठ नागरिक हेल्पलाइन', tel: '14567', description: 'Support for senior citizens: health, legal, pension and abuse.', hours: '8 am – 8 pm', group: 'women-children', icon: 'HeartHandshake' },

  { id: 'manas', name: 'Tele-MANAS mental health', nameHi: 'टेली-मानस मानसिक स्वास्थ्य', tel: '14416', description: 'Free, confidential counselling in Hindi and other languages.', hours: '24×7', group: 'health', icon: 'Brain' },

  { id: 'power', name: 'Electricity complaints', nameHi: 'बिजली शिकायत', tel: '1912', description: 'Power cuts, sparking wires or fallen poles — report to the power company.', hours: '24×7', group: 'utilities', icon: 'Zap' },
  { id: 'lpg', name: 'LPG gas leak', nameHi: 'एलपीजी गैस रिसाव', tel: '1906', description: 'Smell of gas? Don’t switch anything on. Open windows and call.', hours: '24×7', group: 'utilities', icon: 'Flame' },
  { id: 'highway', name: 'Highway emergency', nameHi: 'राजमार्ग आपातकाल', tel: '1033', description: 'Accidents or breakdowns on national highways.', hours: '24×7', group: 'utilities', icon: 'Car' },
  { id: 'rail', name: 'Railway help', nameHi: 'रेलवे सहायता', tel: '139', description: 'Security, medical help and complaints on trains and stations.', hours: '24×7', group: 'utilities', icon: 'TrainFront' },
  { id: 'disaster', name: 'District disaster control room', nameHi: 'जिला आपदा नियंत्रण कक्ष', tel: '1077', description: 'Floods, storms and other disasters in the district.', hours: '24×7', group: 'utilities', icon: 'CloudLightning' },

  { id: 'cyber', name: 'Cyber fraud', nameHi: 'साइबर धोखाधड़ी', tel: '1930', description: 'Lost money to online or UPI fraud? Call immediately to try to block it.', hours: '24×7', group: 'complaints', icon: 'ShieldAlert' },
  { id: 'consumer', name: 'National consumer helpline', nameHi: 'राष्ट्रीय उपभोक्ता हेल्पलाइन', tel: '1915', description: 'Complaints about products, services and shops.', hours: '8 am – 8 pm', group: 'complaints', icon: 'ShoppingBag' },
  { id: 'sampark', name: 'Rajasthan Sampark', nameHi: 'राजस्थान संपर्क', tel: '181', description: 'State government grievance helpline.', hours: '7 am – 11 pm', group: 'complaints', icon: 'Landmark' },

  { id: 'animal', name: 'Stray animal rescue', nameHi: 'आवारा पशु बचाव', description: 'Injured or trapped dogs, cats, birds and other strays.', hours: '24×7', group: 'local', icon: 'PawPrint', demo: true },
  { id: 'cattle', name: 'Cattle on road & gaushala help', nameHi: 'सड़क पर पशु व गौशाला सहायता', description: 'Injured or stray cattle blocking roads.', hours: '6 am – 10 pm', group: 'local', icon: 'Beef', demo: true },
  { id: 'snake', name: 'Snake rescue volunteers', nameHi: 'सर्प बचाव स्वयंसेवक', description: 'Snake in a home or shop? Keep away and request a rescuer.', hours: '24×7', group: 'local', icon: 'Worm', demo: true },
  { id: 'vet', name: 'Veterinary emergency', nameHi: 'पशु चिकित्सा आपातकाल', description: 'Urgent care for pets and livestock.', hours: '24×7', group: 'local', icon: 'Stethoscope', demo: true },
  { id: 'blood', name: 'Blood donor network', nameHi: 'रक्तदाता नेटवर्क', description: 'Find donors for an urgent blood requirement.', hours: '24×7', group: 'local', icon: 'Droplet', demo: true },
  { id: 'pharmacy', name: '24×7 pharmacy', nameHi: '24×7 दवा दुकान', description: 'Medicines at night and on holidays.', hours: '24×7', group: 'local', icon: 'Pill', demo: true },
  { id: 'towing', name: 'Vehicle towing & breakdown', nameHi: 'वाहन टोइंग व ब्रेकडाउन', description: 'Towing after an accident or breakdown in the city.', hours: '24×7', group: 'local', icon: 'Truck', demo: true },
  { id: 'municipal', name: 'Tree fall, drains & streetlights', nameHi: 'पेड़ गिरना, नाली व स्ट्रीटलाइट', description: 'Municipal emergencies: fallen trees, overflowing drains, dead streetlights.', hours: '8 am – 8 pm', group: 'local', icon: 'TreePine', demo: true },
  { id: 'shelter', name: 'Night shelter', nameHi: 'रैन बसेरा', description: 'A safe place to sleep for people without shelter.', hours: '24×7', group: 'local', icon: 'BedDouble', demo: true },
  { id: 'missing', name: 'Missing person help desk', nameHi: 'लापता व्यक्ति सहायता', description: 'Help spreading the word about a missing person — also report to police on 112.', hours: '24×7', group: 'local', icon: 'UserSearch', demo: true }
];
