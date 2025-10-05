"""
Region Configuration - Anchor Currencies and Regional Mappings
"""
from typing import Dict, List

# Anchor Currencies (13 total - most important currencies per region)
ANCHOR_CURRENCIES: Dict[str, List[str]] = {
    "India": ["INR"],
    
    "APAC": [
        "CNY",    # China
        "JPY",    # Japan
        "SGD",    # Singapore
        "HKD",    # Hong Kong
        "KRW"     # South Korea
    ],
    
    "MENA": [
        "SAR",    # Saudi Arabia
        "AED",    # UAE
        "EGP",    # Egypt
        "QAR"     # Qatar
    ],
    
    "LATAM": [
        "BRL",    # Brazil
        "MXN",    # Mexico
        "ARS"     # Argentina
    ],
    
    "North America": [
        "CAD"     # Canada (USD excluded - too global)
    ]
}

# All Regional Currencies (including anchors + supporting currencies)
# Total: ~190 currencies mapped to regions
ALL_REGIONAL_CURRENCIES: Dict[str, List[str]] = {
    "India": [
        "INR"  # Indian Rupee
    ],
    
    "APAC": [
        # Anchors (East Asia & Major Economies)
        "CNY",    # China - Yuan Renminbi
        "JPY",    # Japan - Yen
        "SGD",    # Singapore - Dollar
        "HKD",    # Hong Kong - Dollar
        "KRW",    # South Korea - Won
        
        # Southeast Asia
        "THB",    # Thailand - Baht
        "IDR",    # Indonesia - Rupiah
        "PHP",    # Philippines - Peso
        "VND",    # Vietnam - Dong
        "MYR",    # Malaysia - Ringgit
        "KHR",    # Cambodia - Riel
        "LAK",    # Laos - Kip
        "MMK",    # Myanmar - Kyat
        "BND",    # Brunei - Dollar
        
        # South Asia (excluding India)
        "NPR",    # Nepal - Rupee
        "LKR",    # Sri Lanka - Rupee
        "BDT",    # Bangladesh - Taka
        "PKR",    # Pakistan - Rupee
        "BTN",    # Bhutan - Ngultrum
        "MVR",    # Maldives - Rufiyaa
        "AFN",    # Afghanistan - Afghani
        
        # Oceania
        "AUD",    # Australia - Dollar
        "NZD",    # New Zealand - Dollar
        "FJD",    # Fiji - Dollar
        "PGK",    # Papua New Guinea - Kina
        "WST",    # Samoa - Tala
        "TOP",    # Tonga - Pa'anga
        "VUV",    # Vanuatu - Vatu
        "SBD",    # Solomon Islands - Dollar
        
        # East Asia (Other)
        "TWD",    # Taiwan - Dollar
        "MOP",    # Macau - Pataca
        "KPW",    # North Korea - Won
        "MNT"     # Mongolia - Tugrik
    ],
    
    "MENA": [
        # Anchors (GCC & Major Economies)
        "SAR",    # Saudi Arabia - Riyal
        "AED",    # UAE - Dirham
        "EGP",    # Egypt - Pound
        
        # GCC Countries
        "QAR",    # Qatar - Riyal
        "KWD",    # Kuwait - Dinar
        "OMR",    # Oman - Rial
        "BHD",    # Bahrain - Dinar
        
        # North Africa
        "MAD",    # Morocco - Dirham
        "TND",    # Tunisia - Dinar
        "DZD",    # Algeria - Dinar
        "LYD",    # Libya - Dinar
        "SDG",    # Sudan - Pound
        "SSP",    # South Sudan - Pound
        "MRU",    # Mauritania - Ouguiya
        
        # Levant & Middle East
        "JOD",    # Jordan - Dinar
        "LBP",    # Lebanon - Pound
        "SYP",    # Syria - Pound
        "IQD",    # Iraq - Dinar
        "YER",    # Yemen - Rial
        "ILS",    # Israel - Shekel
        "TRY",    # Turkey - Lira
        "IRR",    # Iran - Rial
        
        # East Africa (Horn of Africa)
        "ETB",    # Ethiopia - Birr
        "ERN",    # Eritrea - Nakfa
        "DJF",    # Djibouti - Franc
        "SOS"     # Somalia - Shilling
    ],
    
    "LATAM": [
        # Anchors (Major Economies)
        "BRL",    # Brazil - Real
        "MXN",    # Mexico - Peso
        "ARS",    # Argentina - Peso
        
        # South America
        "CLP",    # Chile - Peso
        "COP",    # Colombia - Peso
        "PEN",    # Peru - Sol
        "UYU",    # Uruguay - Peso
        "PYG",    # Paraguay - Guarani
        "BOB",    # Bolivia - Boliviano
        "VES",    # Venezuela - Bolivar Soberano
        "VEF",    # Venezuela - Bolivar (old)
        "GYD",    # Guyana - Dollar
        "SRD",    # Suriname - Dollar
        
        # Central America
        "CRC",    # Costa Rica - Colon
        "GTQ",    # Guatemala - Quetzal
        "HNL",    # Honduras - Lempira
        "NIO",    # Nicaragua - Cordoba
        "PAB",    # Panama - Balboa
        "SVC",    # El Salvador - Colon
        "BZD",    # Belize - Dollar
        
        # Caribbean
        "DOP",    # Dominican Republic - Peso
        "JMD",    # Jamaica - Dollar
        "TTD",    # Trinidad and Tobago - Dollar
        "BBD",    # Barbados - Dollar
        "XCD",    # East Caribbean - Dollar
        "HTG",    # Haiti - Gourde
        "CUP",    # Cuba - Peso
        "BSD",    # Bahamas - Dollar
        "BMD",    # Bermuda - Dollar
        "KYD",    # Cayman Islands - Dollar
        "AWG",    # Aruba - Florin
        "ANG"     # Netherlands Antilles - Guilder
    ],
    
    "North America": [
        "USD",    # United States - Dollar
        "CAD"     # Canada - Dollar
    ]
}

# European currencies (can be added to a separate "Europe" region if needed)
EUROPEAN_CURRENCIES: List[str] = [
    # Major European Currencies
    "EUR",    # Eurozone - Euro
    "GBP",    # United Kingdom - Pound Sterling
    "CHF",    # Switzerland - Franc
    "NOK",    # Norway - Krone
    "SEK",    # Sweden - Krona
    "DKK",    # Denmark - Krone
    "ISK",    # Iceland - Krona
    "PLN",    # Poland - Zloty
    "CZK",    # Czech Republic - Koruna
    "HUF",    # Hungary - Forint
    "RON",    # Romania - Leu
    "BGN",    # Bulgaria - Lev
    "HRK",    # Croatia - Kuna
    "RSD",    # Serbia - Dinar
    "BAM",    # Bosnia - Mark
    "MKD",    # North Macedonia - Denar
    "ALL",    # Albania - Lek
    "RUB",    # Russia - Ruble
    "UAH",    # Ukraine - Hryvnia
    "BYN",    # Belarus - Ruble
    "MDL",    # Moldova - Leu
    "GEL",    # Georgia - Lari
    "AMD",    # Armenia - Dram
    "AZN",    # Azerbaijan - Manat
    "KZT",    # Kazakhstan - Tenge
    "UZS",    # Uzbekistan - Som
    "KGS",    # Kyrgyzstan - Som
    "TJS",    # Tajikistan - Somoni
    "TMT"     # Turkmenistan - Manat
]

# African currencies (Sub-Saharan, excluding MENA region)
AFRICAN_CURRENCIES: List[str] = [
    # West Africa
    "NGN",    # Nigeria - Naira
    "GHS",    # Ghana - Cedi
    "XOF",    # West African CFA Franc
    "XAF",    # Central African CFA Franc
    "GMD",    # Gambia - Dalasi
    "SLL",    # Sierra Leone - Leone
    "LRD",    # Liberia - Dollar
    "GNF",    # Guinea - Franc
    "CVE",    # Cape Verde - Escudo
    
    # East Africa
    "KES",    # Kenya - Shilling
    "TZS",    # Tanzania - Shilling
    "UGX",    # Uganda - Shilling
    "RWF",    # Rwanda - Franc
    "BIF",    # Burundi - Franc
    
    # Southern Africa
    "ZAR",    # South Africa - Rand
    "BWP",    # Botswana - Pula
    "NAD",    # Namibia - Dollar
    "SZL",    # Eswatini - Lilangeni
    "LSL",    # Lesotho - Loti
    "ZMW",    # Zambia - Kwacha
    "ZWL",    # Zimbabwe - Dollar
    "MWK",    # Malawi - Kwacha
    "MZN",    # Mozambique - Metical
    "AOA",    # Angola - Kwanza
    
    # Central Africa
    "CDF",    # DR Congo - Franc
    "STN",    # Sao Tome - Dobra
    
    # Indian Ocean
    "MUR",    # Mauritius - Rupee
    "SCR",    # Seychelles - Rupee
    "KMF",    # Comoros - Franc
    "MGA"     # Madagascar - Ariary
]

# Other global currencies and additional currencies
OTHER_CURRENCIES: List[str] = [
    # Pacific Islands (not in APAC)
    "FKP",    # Falkland Islands - Pound
    "GIP",    # Gibraltar - Pound
    "SHP",    # Saint Helena - Pound
    "XPF",    # CFP Franc (French Pacific)
    
    # Historical/Special
    "XDR",    # IMF Special Drawing Rights
    "XAU",    # Gold
    "XAG",    # Silver
    "XPT",    # Platinum
    "XPD",    # Palladium
    
    # Cryptocurrencies (if tracking)
    "BTC",    # Bitcoin
    "ETH",    # Ethereum
    "USDT",   # Tether
    "USDC",   # USD Coin
]

# Global Payment Methods to Exclude (don't use for regional mapping)
GLOBAL_PAYMENT_METHODS: List[str] = [
    "VISA",
    "MASTERCARD",
    "AMEX",
    "AMERICAN_EXPRESS",
    "APPLE_PAY",
    "GOOGLE_PAY",
    "SAMSUNG_PAY",
    "PAYPAL",
    "CARD",
    "CREDIT_CARD",
    "DEBIT_CARD"
]

# Region Display Names
REGION_NAMES: Dict[str, str] = {
    "India": "India",
    "APAC": "APAC (Asia + SEA + China)",
    "MENA": "MENA (GCC + North Africa)",
    "LATAM": "Latin America",
    "North America": "North America + USA"
}

# Region Descriptions
REGION_DESCRIPTIONS: Dict[str, str] = {
    "India": "Indian market with INR currency",
    "APAC": "Asia-Pacific region including Southeast Asia and China",
    "MENA": "Middle East, North Africa, and GCC countries",
    "LATAM": "Latin American countries",
    "North America": "United States and Canada"
}


def get_all_regions() -> List[str]:
    """Get list of all region names"""
    return list(ANCHOR_CURRENCIES.keys())


def get_anchor_currencies(region: str) -> List[str]:
    """Get anchor currencies for a specific region"""
    return ANCHOR_CURRENCIES.get(region, [])


def get_all_currencies(region: str) -> List[str]:
    """Get all currencies for a specific region"""
    return ALL_REGIONAL_CURRENCIES.get(region, [])


def is_anchor_currency(currency: str, region: str) -> bool:
    """Check if a currency is an anchor for a specific region"""
    return currency in ANCHOR_CURRENCIES.get(region, [])


def is_global_payment_method(pm_name: str) -> bool:
    """Check if a payment method is global (should be excluded)"""
    pm_upper = pm_name.upper()
    return any(global_pm in pm_upper for global_pm in GLOBAL_PAYMENT_METHODS)


def get_region_for_currency(currency: str) -> List[str]:
    """Get all regions that include a specific currency"""
    regions = []
    for region, currencies in ALL_REGIONAL_CURRENCIES.items():
        if currency in currencies:
            regions.append(region)
    return regions


def get_all_supported_currencies() -> List[str]:
    """
    Get all currencies supported across all regions
    Returns a deduplicated list of all currency codes
    """
    all_currencies = set()
    
    # Add regional currencies
    for currencies in ALL_REGIONAL_CURRENCIES.values():
        all_currencies.update(currencies)
    
    # Add European currencies
    all_currencies.update(EUROPEAN_CURRENCIES)
    
    # Add African currencies
    all_currencies.update(AFRICAN_CURRENCIES)
    
    # Add other currencies
    all_currencies.update(OTHER_CURRENCIES)
    
    return sorted(list(all_currencies))


def get_currency_count() -> Dict[str, int]:
    """
    Get count of currencies in each category
    
    Returns:
    {
        'regional': 120,
        'european': 30,
        'african': 35,
        'other': 9,
        'total': 194
    }
    """
    regional_currencies = set()
    for currencies in ALL_REGIONAL_CURRENCIES.values():
        regional_currencies.update(currencies)
    
    return {
        'regional': len(regional_currencies),
        'european': len(EUROPEAN_CURRENCIES),
        'african': len(AFRICAN_CURRENCIES),
        'other': len(OTHER_CURRENCIES),
        'total': len(get_all_supported_currencies())
    }


def is_currency_supported(currency: str) -> bool:
    """Check if a currency is supported in any region or category"""
    return currency in get_all_supported_currencies()
