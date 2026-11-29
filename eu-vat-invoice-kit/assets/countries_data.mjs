export const EU_COUNTRIES = [
  {
    "code": "AT",
    "vatPrefix": "AT",
    "name": "Austria",
    "slug": "austria-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 20.0,
    "reducedRates": [
      10.0,
      13.0
    ],
    "superReducedRate": null,
    "parkingRate": 13.0,
    "localVatName": "Umsatzsteuer (USt)",
    "vatFormatRegex": "^ATU[0-9]{8}$",
    "vatFormatHuman": "ATU + 8 digits (9 chars after AT)",
    "sampleVat": "ATU12345678",
    "domesticThreshold": "EUR 55,000 (Kleinunternehmerregelung)",
    "localReverseChargeClause": "Übergang der Steuerschuld gemäß Art. 196 MwStSystRL (Reverse Charge).",
    "filingNotes": "Austrian VAT IDs always begin with ATU followed by 8 digits. Electronic invoicing is mandatory for B2G supplies via e-Rechnung.gv.at, and B2B cross-border EU services require recapitulative statements (Zusammenfassende Meldung).",
    "neighbors": [
      "DE",
      "CZ",
      "SK",
      "SI"
    ]
  },
  {
    "code": "BE",
    "vatPrefix": "BE",
    "name": "Belgium",
    "slug": "belgium-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 21.0,
    "reducedRates": [
      6.0,
      12.0
    ],
    "superReducedRate": null,
    "parkingRate": 12.0,
    "localVatName": "BTW / TVA (Belasting over de toegevoegde waarde)",
    "vatFormatRegex": "^BE[01][0-9]{9}$",
    "vatFormatHuman": "BE + 0 or 1 + 9 digits (10 digits total)",
    "sampleVat": "BE0123456789",
    "domesticThreshold": "EUR 25,000",
    "localReverseChargeClause": "Btw verlegd / Autoliquidation — Art. 196 Directive 2006/112/EC.",
    "filingNotes": "Belgian VAT numbers are 10 digits starting with 0 or 1. Belgium mandates structured Peppol B2B e-invoicing for domestic VAT-registered businesses starting in 2026; cross-border B2B SaaS uses EU reverse charge.",
    "neighbors": [
      "NL",
      "FR",
      "DE",
      "LU"
    ]
  },
  {
    "code": "BG",
    "vatPrefix": "BG",
    "name": "Bulgaria",
    "slug": "bulgaria-vat-reverse-charge-guide.html",
    "currency": "BGN",
    "eurozone": false,
    "standardRate": 20.0,
    "reducedRates": [
      9.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Данък върху добавената стойност (ДДС)",
    "vatFormatRegex": "^BG[0-9]{9,10}$",
    "vatFormatHuman": "BG + 9 or 10 digits",
    "sampleVat": "BG123456789",
    "domesticThreshold": "BGN 100,000 (approx. EUR 51,130)",
    "localReverseChargeClause": "Обратно начисляване на ДДС съгласно чл. 196 от Директива 2006/112/ЕО.",
    "filingNotes": "Legal entities in Bulgaria typically hold a 9-digit BG VAT ID while sole proprietors use a 10-digit ID. Monthly VAT returns and VIES declarations are due by the 14th of the following month.",
    "neighbors": [
      "RO",
      "GR",
      "HR",
      "HU"
    ]
  },
  {
    "code": "HR",
    "vatPrefix": "HR",
    "name": "Croatia",
    "slug": "croatia-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 25.0,
    "reducedRates": [
      5.0,
      13.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Porez na dodanu vrijednost (PDV)",
    "vatFormatRegex": "^HR[0-9]{11}$",
    "vatFormatHuman": "HR + 11 digits (OIB)",
    "sampleVat": "HR12345678901",
    "domesticThreshold": "EUR 60,000",
    "localReverseChargeClause": "Prijenos porezne obveze prema članku 196. Direktive 2006/112/EZ.",
    "filingNotes": "Croatian VAT IDs match the 11-digit personal/business identification number (OIB) prefixed with HR. Croatia joined the Eurozone in 2023 and enforces fiscalization and e-invoicing for public procurement.",
    "neighbors": [
      "SI",
      "HU",
      "IT",
      "AT"
    ]
  },
  {
    "code": "CY",
    "vatPrefix": "CY",
    "name": "Cyprus",
    "slug": "cyprus-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 19.0,
    "reducedRates": [
      5.0,
      9.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Φόρος Προστιθέμενης Αξίας (ΦΠΑ)",
    "vatFormatRegex": "^CY[0-9]{8}[A-Z]$",
    "vatFormatHuman": "CY + 8 digits + 1 letter",
    "sampleVat": "CY12345678L",
    "domesticThreshold": "EUR 15,600",
    "localReverseChargeClause": "Αντίστροφη χρέωση — Reverse Charge (Article 196, Directive 2006/112/EC).",
    "filingNotes": "Cyprus has one of the lowest standard VAT rates in the EU (19%) and is a common SaaS holding hub. Ensure the buyer's CY VAT number is active in VIES before applying 0% B2B reverse charge.",
    "neighbors": [
      "GR",
      "MT",
      "IT",
      "BG"
    ]
  },
  {
    "code": "CZ",
    "vatPrefix": "CZ",
    "name": "Czechia",
    "slug": "czechia-vat-reverse-charge-guide.html",
    "currency": "CZK",
    "eurozone": false,
    "standardRate": 21.0,
    "reducedRates": [
      12.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Daň z přidané hodnoty (DPH)",
    "vatFormatRegex": "^CZ[0-9]{8,10}$",
    "vatFormatHuman": "CZ + 8, 9, or 10 digits",
    "sampleVat": "CZ12345678",
    "domesticThreshold": "CZK 2,000,000 (approx. EUR 80,000)",
    "localReverseChargeClause": "Daň odvede zákazník (Reverse Charge — čl. 196 směrnice 2006/112/ES).",
    "filingNotes": "Czechia consolidated its reduced VAT rates into a single 12% reduced rate while keeping the 21% standard rate. Czech businesses receiving cross-border B2B SaaS may register as 'identified persons' (identifikovaná osoba) to self-assess reverse-charge VAT.",
    "neighbors": [
      "DE",
      "AT",
      "SK",
      "PL"
    ]
  },
  {
    "code": "DK",
    "vatPrefix": "DK",
    "name": "Denmark",
    "slug": "denmark-vat-reverse-charge-guide.html",
    "currency": "DKK",
    "eurozone": false,
    "standardRate": 25.0,
    "reducedRates": [],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Moms (Merværdiafgift)",
    "vatFormatRegex": "^DK[0-9]{8}$",
    "vatFormatHuman": "DK + 8 digits (CVR)",
    "sampleVat": "DK12345678",
    "domesticThreshold": "DKK 50,000 (approx. EUR 6,700)",
    "localReverseChargeClause": "Omvendt betalingspligt — Reverse Charge (Artikel 196, Direktiv 2006/112/EF).",
    "filingNotes": "Denmark applies a flat 25% standard VAT rate with no reduced rates on digital services or software. Danish VAT IDs use the 8-digit CVR business registration number prefixed with DK.",
    "neighbors": [
      "SE",
      "DE",
      "NL",
      "FI"
    ]
  },
  {
    "code": "EE",
    "vatPrefix": "EE",
    "name": "Estonia",
    "slug": "estonia-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 24.0,
    "reducedRates": [
      9.0,
      13.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Käibemaks (KM)",
    "vatFormatRegex": "^EE[0-9]{9}$",
    "vatFormatHuman": "EE + 9 digits (KMKR)",
    "sampleVat": "EE123456789",
    "domesticThreshold": "EUR 40,000",
    "localReverseChargeClause": "Pöördmaksustamine — Reverse Charge (Direktiiv 2006/112/EÜ art 196).",
    "filingNotes": "Estonia raised its standard VAT rate to 24% in July 2025 (from 22%). Popular among e-Residency indie founders; non-VAT-registered OÜ entities purchasing cross-border B2B SaaS must register for limited VAT liability to self-assess reverse charge.",
    "neighbors": [
      "FI",
      "LV",
      "LT",
      "SE"
    ]
  },
  {
    "code": "FI",
    "vatPrefix": "FI",
    "name": "Finland",
    "slug": "finland-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 25.5,
    "reducedRates": [
      10.0,
      14.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Arvonlisävero (ALV)",
    "vatFormatRegex": "^FI[0-9]{8}$",
    "vatFormatHuman": "FI + 8 digits",
    "sampleVat": "FI12345678",
    "domesticThreshold": "EUR 20,000",
    "localReverseChargeClause": "Käännetty verovelvollisuus — Reverse Charge (Direktiivi 2006/112/EY 196 art.).",
    "filingNotes": "Finland increased its standard VAT rate from 24% to 25.5% in September 2024 — the second-highest in the EU after Hungary. Always verify your invoice calculation engine supports half-percentage rates like 25.5%.",
    "neighbors": [
      "SE",
      "EE",
      "DK",
      "LV"
    ]
  },
  {
    "code": "FR",
    "vatPrefix": "FR",
    "name": "France",
    "slug": "france-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 20.0,
    "reducedRates": [
      5.5,
      10.0
    ],
    "superReducedRate": 2.1,
    "parkingRate": null,
    "localVatName": "Taxe sur la valeur ajoutée (TVA)",
    "vatFormatRegex": "^FR[A-HJ-NP-Z0-9]{2}[0-9]{9}$",
    "vatFormatHuman": "FR + 2 alphanumeric key chars + 9-digit SIREN",
    "sampleVat": "FR12345678901",
    "domesticThreshold": "EUR 37,500 (services) / EUR 85,000 (goods)",
    "localReverseChargeClause": "Autoliquidation de la TVA par le preneur — Article 283-2 du CGI / Article 196 de la directive 2006/112/CE.",
    "filingNotes": "French VAT numbers consist of FR + a 2-character key (excluding O and I) + the 9-digit SIREN. France is phasing in mandatory B2B e-invoicing and e-reporting (Chorus Pro / PDP) starting September 2026.",
    "neighbors": [
      "BE",
      "DE",
      "ES",
      "IT"
    ]
  },
  {
    "code": "DE",
    "vatPrefix": "DE",
    "name": "Germany",
    "slug": "germany-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 19.0,
    "reducedRates": [
      7.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Umsatzsteuer (USt / MwSt)",
    "vatFormatRegex": "^DE[0-9]{9}$",
    "vatFormatHuman": "DE + 9 digits (USt-IdNr.)",
    "sampleVat": "DE123456789",
    "domesticThreshold": "EUR 25,000 prior year (Kleinunternehmerregelung)",
    "localReverseChargeClause": "Steuerschuldnerschaft des Leistungsempfängers gemäß § 13b UStG / Art. 196 MwStSystRL.",
    "filingNotes": "Germany requires domestic B2B businesses to receive structured e-invoices (XRechnung / ZUGFeRD) from 2025 onward. For cross-border B2B SaaS, quote the buyer's USt-IdNr. (DE + 9 digits) and cite § 13b UStG / Art. 196 reverse charge.",
    "neighbors": [
      "NL",
      "FR",
      "AT",
      "PL"
    ]
  },
  {
    "code": "GR",
    "vatPrefix": "EL",
    "name": "Greece",
    "slug": "greece-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 24.0,
    "reducedRates": [
      6.0,
      13.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Φόρος Προστιθέμενης Αξίας (ΦΠΑ)",
    "vatFormatRegex": "^EL[0-9]{9}$",
    "vatFormatHuman": "EL + 9 digits (VIES uses EL, not ISO GR)",
    "sampleVat": "EL123456789",
    "domesticThreshold": "EUR 10,000",
    "localReverseChargeClause": "Αντίστροφη επιβάρυνση — Reverse Charge (Άρθρο 196 Οδηγίας 2006/112/ΕΚ).",
    "filingNotes": "Critical gotcha: Greece's ISO 3166 country code is GR, but its official EU VIES VAT prefix is EL (Ellas) followed by 9 digits. Always normalize GR to EL before running VIES checks or filing EC Sales Lists.",
    "neighbors": [
      "CY",
      "BG",
      "IT",
      "MT"
    ]
  },
  {
    "code": "HU",
    "vatPrefix": "HU",
    "name": "Hungary",
    "slug": "hungary-vat-reverse-charge-guide.html",
    "currency": "HUF",
    "eurozone": false,
    "standardRate": 27.0,
    "reducedRates": [
      5.0,
      18.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Általános forgalmi adó (ÁFA)",
    "vatFormatRegex": "^HU[0-9]{8}$",
    "vatFormatHuman": "HU + 8 digits",
    "sampleVat": "HU12345678",
    "domesticThreshold": "HUF 18,000,000 (approx. EUR 45,000)",
    "localReverseChargeClause": "Fordított adózás — Reverse Charge (2006/112/EK irányelv 196. cikk).",
    "filingNotes": "Hungary has the highest standard VAT rate in the European Union at 27%. Domestic Hungarian taxpayers must report B2B/B2C invoices in real time to the NAV Online Számla API; foreign B2B SaaS sellers apply reverse charge.",
    "neighbors": [
      "AT",
      "SK",
      "RO",
      "HR"
    ]
  },
  {
    "code": "IE",
    "vatPrefix": "IE",
    "name": "Ireland",
    "slug": "ireland-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 23.0,
    "reducedRates": [
      9.0,
      13.5
    ],
    "superReducedRate": 4.8,
    "parkingRate": 13.5,
    "localVatName": "Value-Added Tax (VAT / CBL)",
    "vatFormatRegex": "^IE([0-9]{7}[A-W][A-IW]?|[0-9][A-Z+*][0-9]{5}[A-W])$",
    "vatFormatHuman": "IE + 7 digits + 1-2 letters (or old 8-char format)",
    "sampleVat": "IE1234567WA",
    "domesticThreshold": "EUR 42,500 (services) / EUR 85,000 (goods)",
    "localReverseChargeClause": "Reverse Charge applies — VAT to be accounted for by the recipient under Article 196 of Directive 2006/112/EC.",
    "filingNotes": "Ireland is the European headquarters for many major tech platforms (Stripe, Google, Meta). Irish VAT IDs support both 8-character and 9-character (two trailing letters) formats in VIES.",
    "neighbors": [
      "FR",
      "NL",
      "BE",
      "ES"
    ]
  },
  {
    "code": "IT",
    "vatPrefix": "IT",
    "name": "Italy",
    "slug": "italy-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 22.0,
    "reducedRates": [
      5.0,
      10.0
    ],
    "superReducedRate": 4.0,
    "parkingRate": null,
    "localVatName": "Imposta sul valore aggiunto (IVA)",
    "vatFormatRegex": "^IT[0-9]{11}$",
    "vatFormatHuman": "IT + 11 digits (Partita IVA)",
    "sampleVat": "IT12345678901",
    "domesticThreshold": "EUR 85,000 (Regime Forfettario)",
    "localReverseChargeClause": "Inversione contabile — Reverse Charge (Art. 196 Direttiva 2006/112/CE).",
    "filingNotes": "Italy enforces mandatory FatturaPA XML e-invoicing via Sistema di Interscambio (SdI) for domestic businesses, and Italian buyers self-report foreign B2B invoices via TD17/TD18 XML documents to SdI.",
    "neighbors": [
      "FR",
      "AT",
      "SI",
      "HR"
    ]
  },
  {
    "code": "LV",
    "vatPrefix": "LV",
    "name": "Latvia",
    "slug": "latvia-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 21.0,
    "reducedRates": [
      5.0,
      12.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Pievienotās vērtības nodoklis (PVN)",
    "vatFormatRegex": "^LV[0-9]{11}$",
    "vatFormatHuman": "LV + 11 digits",
    "sampleVat": "LV12345678901",
    "domesticThreshold": "EUR 50,000",
    "localReverseChargeClause": "Nodokļa apgrieztā maksāšana — Reverse Charge (Direktīvas 2006/112/EK 196. pants).",
    "filingNotes": "Latvian VAT numbers always contain 11 digits after LV (matching the registration number for companies or personal code for individuals). Standard 21% VAT applies to B2C digital services.",
    "neighbors": [
      "EE",
      "LT",
      "FI",
      "SE"
    ]
  },
  {
    "code": "LT",
    "vatPrefix": "LT",
    "name": "Lithuania",
    "slug": "lithuania-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 21.0,
    "reducedRates": [
      5.0,
      9.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Pridėtinės vertės mokestis (PVM)",
    "vatFormatRegex": "^LT([0-9]{9}|[0-9]{12})$",
    "vatFormatHuman": "LT + 9 or 12 digits",
    "sampleVat": "LT123456789",
    "domesticThreshold": "EUR 45,000",
    "localReverseChargeClause": "Atvirkštinis apmokestinimas — Reverse Charge (Direktyvos 2006/112/EB 196 str.).",
    "filingNotes": "Lithuanian VAT IDs are either 9 digits (legal entities) or 12 digits (temporarily registered taxpayers). Lithuania requires i.SAF electronic invoice register reporting for local VAT payers.",
    "neighbors": [
      "LV",
      "PL",
      "EE",
      "DE"
    ]
  },
  {
    "code": "LU",
    "vatPrefix": "LU",
    "name": "Luxembourg",
    "slug": "luxembourg-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 17.0,
    "reducedRates": [
      8.0
    ],
    "superReducedRate": 3.0,
    "parkingRate": 14.0,
    "localVatName": "Taxe sur la valeur ajoutée (TVA)",
    "vatFormatRegex": "^LU[0-9]{8}$",
    "vatFormatHuman": "LU + 8 digits",
    "sampleVat": "LU12345678",
    "domesticThreshold": "EUR 50,000",
    "localReverseChargeClause": "Autoliquidation — Reverse Charge (Article 196, Directive 2006/112/CE).",
    "filingNotes": "Luxembourg has the lowest standard VAT rate in the European Union at 17%. However, B2C digital services are taxed at the buyer's Member State rate under EU OSS rules, not the seller's rate.",
    "neighbors": [
      "BE",
      "FR",
      "DE",
      "NL"
    ]
  },
  {
    "code": "MT",
    "vatPrefix": "MT",
    "name": "Malta",
    "slug": "malta-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 18.0,
    "reducedRates": [
      5.0,
      7.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Value-Added Tax (VAT)",
    "vatFormatRegex": "^MT[0-9]{8}$",
    "vatFormatHuman": "MT + 8 digits",
    "sampleVat": "MT12345678",
    "domesticThreshold": "EUR 35,000 (services/goods)",
    "localReverseChargeClause": "Reverse Charge — Customer to account for VAT under Article 196 of Directive 2006/112/EC.",
    "filingNotes": "Malta offers the second-lowest standard VAT rate in the EU (18%). Maltese VAT IDs consist of MT followed by 8 digits; B2B SaaS sales to Maltese companies qualify for 0% reverse charge once verified on VIES.",
    "neighbors": [
      "IT",
      "GR",
      "CY",
      "ES"
    ]
  },
  {
    "code": "NL",
    "vatPrefix": "NL",
    "name": "Netherlands",
    "slug": "netherlands-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 21.0,
    "reducedRates": [
      9.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Omzetbelasting (BTW)",
    "vatFormatRegex": "^NL[0-9]{9}B[0-9]{2}$",
    "vatFormatHuman": "NL + 9 digits + B + 2 digits (12 chars after NL)",
    "sampleVat": "NL123456789B01",
    "domesticThreshold": "EUR 20,000 (KOR — Kleineondernemersregeling)",
    "localReverseChargeClause": "Btw verlegd — Reverse Charge (Artikel 196 Richtlijn 2006/112/EG).",
    "filingNotes": "Dutch VAT IDs (btw-identificatienummer) always include the letter 'B' at position 10 followed by a 2-digit suffix (usually B01). Sole proprietors receive a privacy-preserving btw-id separate from their BSN.",
    "neighbors": [
      "BE",
      "DE",
      "LU",
      "DK"
    ]
  },
  {
    "code": "PL",
    "vatPrefix": "PL",
    "name": "Poland",
    "slug": "poland-vat-reverse-charge-guide.html",
    "currency": "PLN",
    "eurozone": false,
    "standardRate": 23.0,
    "reducedRates": [
      5.0,
      8.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Podatek od towarów i usług (VAT)",
    "vatFormatRegex": "^PL[0-9]{10}$",
    "vatFormatHuman": "PL + 10 digits (NIP)",
    "sampleVat": "PL1234567890",
    "domesticThreshold": "PLN 200,000 (approx. EUR 46,000)",
    "localReverseChargeClause": "Odwrotne obciążenie — Reverse Charge (Art. 196 Dyrektywy 2006/112/WE).",
    "filingNotes": "Polish VAT IDs use the 10-digit NIP prefixed with PL. Poland is rolling out mandatory national e-invoicing via KSeF (Krajowy System e-Faktur) in 2026 alongside JPK_V7M SAF-T reporting.",
    "neighbors": [
      "DE",
      "CZ",
      "SK",
      "LT"
    ]
  },
  {
    "code": "PT",
    "vatPrefix": "PT",
    "name": "Portugal",
    "slug": "portugal-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 23.0,
    "reducedRates": [
      6.0,
      13.0
    ],
    "superReducedRate": null,
    "parkingRate": 13.0,
    "localVatName": "Imposto sobre o Valor Acrescentado (IVA)",
    "vatFormatRegex": "^PT[0-9]{9}$",
    "vatFormatHuman": "PT + 9 digits (NIF)",
    "sampleVat": "PT123456789",
    "domesticThreshold": "EUR 15,000",
    "localReverseChargeClause": "IVA — autoliquidação (Artigo 196.º da Diretiva 2006/112/CE).",
    "filingNotes": "Mainland Portugal applies 23% standard VAT (Madeira 22%, Azores 16%). Domestic Portuguese invoicing requires certified billing software with ATCUD codes and monthly SAF-T (PT) submission.",
    "neighbors": [
      "ES",
      "FR",
      "IE",
      "IT"
    ]
  },
  {
    "code": "RO",
    "vatPrefix": "RO",
    "name": "Romania",
    "slug": "romania-vat-reverse-charge-guide.html",
    "currency": "RON",
    "eurozone": false,
    "standardRate": 19.0,
    "reducedRates": [
      5.0,
      9.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Taxa pe valoarea adăugată (TVA)",
    "vatFormatRegex": "^RO[0-9]{2,10}$",
    "vatFormatHuman": "RO + 2 to 10 digits (CUI/CIF)",
    "sampleVat": "RO12345678",
    "domesticThreshold": "RON 300,000 (approx. EUR 60,000)",
    "localReverseChargeClause": "Taxare inversă — Reverse Charge (Art. 196 Directiva 2006/112/CE).",
    "filingNotes": "Romania mandates RO e-Factura for domestic B2B and B2C transactions and SAF-T (D406) reporting. Non-resident SaaS providers invoicing Romanian VAT-registered entities apply 0% B2B reverse charge.",
    "neighbors": [
      "BG",
      "HU",
      "SK",
      "PL"
    ]
  },
  {
    "code": "SK",
    "vatPrefix": "SK",
    "name": "Slovakia",
    "slug": "slovakia-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 23.0,
    "reducedRates": [
      5.0,
      19.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Daň z pridanej hodnoty (DPH)",
    "vatFormatRegex": "^SK[0-9]{10}$",
    "vatFormatHuman": "SK + 10 digits (IČ DPH)",
    "sampleVat": "SK2021234567",
    "domesticThreshold": "EUR 50,000",
    "localReverseChargeClause": "Prenesenie daňovej povinnosti — Reverse Charge (čl. 196 smernice 2006/112/ES).",
    "filingNotes": "Slovakia increased its standard VAT rate from 20% to 23% effective January 2025, with reduced rates at 19% and 5%. Slovak VAT numbers (IČ DPH) are 10 digits divisible by 11.",
    "neighbors": [
      "CZ",
      "AT",
      "HU",
      "PL"
    ]
  },
  {
    "code": "SI",
    "vatPrefix": "SI",
    "name": "Slovenia",
    "slug": "slovenia-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 22.0,
    "reducedRates": [
      5.0,
      9.5
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Davek na dodano vrednost (DDV)",
    "vatFormatRegex": "^SI[0-9]{8}$",
    "vatFormatHuman": "SI + 8 digits (ID za DDV)",
    "sampleVat": "SI12345678",
    "domesticThreshold": "EUR 60,000",
    "localReverseChargeClause": "Obrnjena davčna obveznost — Reverse Charge (člen 196 Direktive 2006/112/ES).",
    "filingNotes": "Slovenia raised its domestic VAT registration threshold to EUR 60,000 in 2025. Slovenian businesses purchasing cross-border B2B SaaS must obtain an 'atypical' DDV ID (SI + 8 digits) to self-assess VAT.",
    "neighbors": [
      "AT",
      "IT",
      "HR",
      "HU"
    ]
  },
  {
    "code": "ES",
    "vatPrefix": "ES",
    "name": "Spain",
    "slug": "spain-vat-reverse-charge-guide.html",
    "currency": "EUR",
    "eurozone": true,
    "standardRate": 21.0,
    "reducedRates": [
      10.0
    ],
    "superReducedRate": 4.0,
    "parkingRate": null,
    "localVatName": "Impuesto sobre el Valor Añadido (IVA)",
    "vatFormatRegex": "^ES[A-Z0-9][0-9]{7}[A-Z0-9]$",
    "vatFormatHuman": "ES + letter/digit + 7 digits + letter/digit (NIF/CIF)",
    "sampleVat": "ESB12345678",
    "domesticThreshold": "EUR 0 (no general small-business exemption)",
    "localReverseChargeClause": "Inversión del sujeto pasivo — Artículo 196 de la Directiva 2006/112/CE.",
    "filingNotes": "Spanish companies must be specifically registered in the ROI (Registro de Operadores Intracomunitarios) to appear active in VIES; a domestic NIF alone is not sufficient for intra-EU 0% reverse charge. Note: Canary Islands (IGIC), Ceuta, and Melilla are outside the EU VAT area.",
    "neighbors": [
      "PT",
      "FR",
      "IT",
      "IE"
    ]
  },
  {
    "code": "SE",
    "vatPrefix": "SE",
    "name": "Sweden",
    "slug": "sweden-vat-reverse-charge-guide.html",
    "currency": "SEK",
    "eurozone": false,
    "standardRate": 25.0,
    "reducedRates": [
      6.0,
      12.0
    ],
    "superReducedRate": null,
    "parkingRate": null,
    "localVatName": "Mervärdesskatt (Moms)",
    "vatFormatRegex": "^SE[0-9]{10}01$",
    "vatFormatHuman": "SE + 10 digits + 01 (12 digits total)",
    "sampleVat": "SE123456789001",
    "domesticThreshold": "SEK 120,000 (approx. EUR 10,500)",
    "localReverseChargeClause": "Omvänd skattskyldighet — Reverse Charge (Artikel 196, Direktiv 2006/112/EG).",
    "filingNotes": "Swedish VAT numbers always have 12 digits after SE and end with '01'. Sweden applies a 25% standard VAT rate on SaaS and digital downloads; B2B cross-border invoices use reverse charge with verified SE VAT IDs.",
    "neighbors": [
      "DK",
      "FI",
      "EE",
      "DE"
    ]
  }
];
