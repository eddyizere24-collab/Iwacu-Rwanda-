/**
 * src/leaders/i18n/rw.ts
 * Kinyarwanda is the leading language (section 10). Short sentences,
 * everyday words, polite imperative. en.ts is type-checked against
 * the exact shape of this file — see i18n/index.ts.
 */

export interface Dictionary {
  common: {
    save: string;
    cancel: string;
    confirm: string;
    retry: string;
    copy: string;
    copied: string;
    close: string;
    add: string;
    search: string;
    loading: string;
    offline: string;
    requiredField: string;
    all: string;
  };
  levels: {
    country: string;
    district: string;
    sector: string;
    cell: string;
    village: string;
  };
  positions: {
    groupLabel: string;
    mayor: string;
    deputyMayorEconomic: string;
    deputyMayorSocial: string;
    sectorExecSecretary: string;
    cellExecSecretary: string;
    villageLeader: string;
  };
  auth: {
    chooseLevel: string;
    choosePlace: string;
    searchPlacePlaceholder: string;
    keyLabel: string;
    keyPlaceholder: string;
    signIn: string;
    signOut: string;
    wrongKey: string;
    forgotKeyHint: string;
  };
  tabs: {
    home: string;
    leaders: string;
    myArea: string;
    messages: string;
    assistant: string;
  };
  topbar: {
    menuLanguage: string;
    menuSignOut: string;
  };
  home: {
    greeting: string;
    todoTitle: string;
    noLeaderRecorded: string;
    tapToAdd: string;
    unreadMessages: string;
    allDone: string;
    searchPlaceholder: string;
    backToParent: string;
    noPlacesHere: string;
    leaderRecorded: string;
    provincesTitle: string;
  };
  leaders: {
    title: string;
    searchPlaceholder: string;
    levelFilterAll: string;
    addLeader: string;
    editLeader: string;
    leaderDetails: string;
    call: string;
    fieldPlace: string;
    fieldPosition: string;
    fieldFirstName: string;
    fieldLastName: string;
    moreFieldsGroup: string;
    fieldPhone: string;
    fieldEmail: string;
    fieldStartDate: string;
    fieldOfficeLocation: string;
    fieldWorkingHours: string;
    fieldGoals: string;
    fieldSocialLinks: string;
    endTerm: string;
    endTermConfirm: string;
    savedToast: string;
    endedToast: string;
    conflictActiveHolder: string;
    conflictEndAndAdd: string;
    phoneInvalid: string;
    emptyList: string;
    importTitle: string;
    importHelp: string;
    importRun: string;
    importSummary: string;
    importFailedLine: string;
  };
  myArea: {
    title: string;
    breadcrumbHome: string;
    statusHasLeader: string;
    statusNoLeader: string;
    keyIconHint: string;
    registerVillage: string;
    villageNamePlaceholder: string;
    emptyChildren: string;
  };
  keys: {
    sheetTitle: string;
    currentKey: string;
    changeKey: string;
    changeKeyConfirm: string;
    resetDoneToast: string;
  };
  messages: {
    title: string;
    composerPlaceholder: string;
    send: string;
    sending: string;
    sendFailed: string;
    readLabel: string;
    broadcast: string;
    broadcastConfirm: string;
    broadcastSenderLabel: string;
    emptyConversations: string;
    emptyThread: string;
  };
  assistant: {
    title: string;
    placeholder: string;
    thinking: string;
    confirmCardTitle: string;
    confirmButton: string;
    cancelButton: string;
    doneToast: string;
    cancelledToast: string;
    chipFindMissing: string;
    chipSearchLeader: string;
    chipSendMessage: string;
    nothingFound: string;
    tryAnotherWay: string;
    errorGeneric: string;
    outOfScope: string;
  };
  states: {
    emptyGeneric: string;
    errorGeneric: string;
    errorRetry: string;
    offlineNote: string;
  };
}

export const rw: Dictionary = {
  common: {
    save: "Bika",
    cancel: "Reka",
    confirm: "Emeza",
    retry: "Ongera ugerageze",
    copy: "Koporora",
    copied: "Byakoporowe",
    close: "Funga",
    add: "Ongeraho",
    search: "Shakisha",
    loading: "Birimo gupakira...",
    offline: "Nta interineti. Bizasubira gukora ihita iboneka.",
    requiredField: "Uyu mwanya ukenewe",
    all: "Byose",
  },
  levels: {
    country: "Igihugu",
    district: "Akarere",
    sector: "Umurenge",
    cell: "Akagari",
    village: "Umudugudu",
  },
  positions: {
    groupLabel: "Umwanya",
    mayor: "Umuyobozi w'Akarere",
    deputyMayorEconomic: "Umuyobozi Wungirije ushinzwe Ubukungu",
    deputyMayorSocial: "Umuyobozi Wungirije ushinzwe Imibereho",
    sectorExecSecretary: "Umunyamabanga Nshingwabikorwa w'Umurenge",
    cellExecSecretary: "Umunyamabanga Nshingwabikorwa w'Akagari",
    villageLeader: "Umukuru w'Umudugudu",
  },
  auth: {
    chooseLevel: "Hitamo urwego",
    choosePlace: "Hitamo aho uyoboye",
    searchPlacePlaceholder: "Shakisha...",
    keyLabel: "Umubare w'ibanga",
    keyPlaceholder: "000000",
    signIn: "Injira",
    signOut: "Sohoka",
    wrongKey: "Umubare w'ibanga ntago ari wo. Ongera ugerageze.",
    forgotKeyHint: "Wibagiwe cyangwa uhindutse? Hamagara urwego ruri hejuru yawe, ruzagufasha guhindura umubare w'ibanga.",
  },
  tabs: {
    home: "Ahabanza",
    leaders: "Abayobozi",
    myArea: "Aho nyobora",
    messages: "Ubutumwa",
    assistant: "Umufasha",
  },
  topbar: {
    menuLanguage: "Ururimi",
    menuSignOut: "Sohoka",
  },
  home: {
    greeting: "Muraho, {officeName}",
    todoTitle: "Ibikenewe",
    noLeaderRecorded: "Nta muyobozi wanditswe",
    tapToAdd: "Kanda wongere",
    searchPlaceholder: "Shakisha ahantu hose",
    backToParent: "Subira inyuma",
    noPlacesHere: "Nta hantu hari hano.",
    leaderRecorded: "Hari umuyobozi wanditswe",
    provincesTitle: "Intara n'Umujyi wa Kigali",
    unreadMessages: "Ubutumwa butarasomwa",
    allDone: "Nta kindi gikenewe ubu. Byose biratunganye.",
  },
  leaders: {
    title: "Abayobozi",
    searchPlaceholder: "Shakisha umuyobozi...",
    levelFilterAll: "Inzego zose",
    addLeader: "Ongeraho umuyobozi",
    editLeader: "Hindura umuyobozi",
    leaderDetails: "Amakuru y'umuyobozi",
    call: "Hamagara",
    fieldPlace: "Aho ayobora",
    fieldPosition: "Umwanya",
    fieldFirstName: "Izina rya mbere",
    fieldLastName: "Izina rya kabiri",
    moreFieldsGroup: "Ibindi",
    fieldPhone: "Telefoni",
    fieldEmail: "Imeyili",
    fieldStartDate: "Itariki yatangiye",
    fieldOfficeLocation: "Aho ibiro biherereye",
    fieldWorkingHours: "Amasaha y'akazi",
    fieldGoals: "Intego",
    fieldSocialLinks: "Imbuga nkoranyambaga",
    endTerm: "Yarangije manda",
    endTermConfirm: "Urifuza kwemeza ko {name} yarangije manda?",
    savedToast: "Byabitswe",
    endedToast: "Manda yarangiye",
    conflictActiveHolder: "{name} ari mu mwanya w'uyu muyobozi ubu. Urifuza kurangiza manda ye hanyuma ushyireho uyu mushya?",
    conflictEndAndAdd: "Rangiza manda umushyireho uyu",
    phoneInvalid: "Nimuro ya telefoni ntago ari yo. Ikoreshwa: 07X XXX XXXX",
    importTitle: "Injiza urutonde",
    importHelp: "Andika umuyobozi umwe kuri buri murongo:\nAho ; Amazina ; Telefone ; Imeri\nUrugero: Gasabo > Kinyinya > Gasharu ; Uwimana Jean ; 0788123456",
    importRun: "Injiza",
    importSummary: "{created} bongeweho, {skipped} basanzwemo, {failed} binaniranye",
    importFailedLine: "Umurongo {line}: {reason}",
    emptyList: "Nta muyobozi uraboneka. Kanda + wongere.",
  },
  myArea: {
    title: "Aho nyobora",
    breadcrumbHome: "Aho nyobora",
    statusHasLeader: "Hari umuyobozi",
    statusNoLeader: "Nta muyobozi",
    keyIconHint: "Umubare w'ibanga",
    registerVillage: "Andika umudugudu",
    villageNamePlaceholder: "Izina ry'umudugudu",
    emptyChildren: "Nta hantu haboneka hano.",
  },
  keys: {
    sheetTitle: "Umubare w'ibanga",
    currentKey: "Umubare ugezweho",
    changeKey: "Hindura",
    changeKeyConfirm: "Urifuza gukora undi mubare w'ibanga mushya? Uwo uriho ntuzongera gukora.",
    resetDoneToast: "Umubare mushya wakozwe",
  },
  messages: {
    title: "Ubutumwa",
    composerPlaceholder: "Andika ubutumwa...",
    send: "Ohereza",
    sending: "Birimo koherezwa...",
    sendFailed: "Ntibyagenze. Kanda hano wongere ugerageze.",
    readLabel: "Byasomwe",
    broadcast: "Ohereza ku bose",
    broadcastConfirm: "Uyu butumwa buzajya ku nzego zose ziri munsi yawe. Emeza?",
    broadcastSenderLabel: "Ubutumwa rusange",
    emptyConversations: "Nta butumwa burahari.",
    emptyThread: "Tangira ikiganiro.",
  },
  assistant: {
    title: "Umufasha (Iwacu AI)",
    placeholder: "Baza ikibazo...",
    thinking: "Umufasha arimo gutekereza...",
    confirmCardTitle: "Emeza iki gikorwa",
    confirmButton: "Emeza",
    cancelButton: "Reka",
    doneToast: "Byakozwe",
    cancelledToast: "Byahagaritswe",
    chipFindMissing: "Abayobozi bataraboneka",
    chipSearchLeader: "Shakisha umuyobozi",
    chipSendMessage: "Ohereza ubutumwa",
    nothingFound: "Nta kintu cyabonetse.",
    tryAnotherWay: "Gerageza ubaze ukundi, cyangwa ureba muri Abayobozi.",
    errorGeneric: "Habayeho ikibazo. Ongera ugerageze.",
    outOfScope: "Ibyo ntibiri mu nzego ugenzura.",
  },
  states: {
    emptyGeneric: "Nta kintu kiraboneka.",
    errorGeneric: "Habayeho ikibazo.",
    errorRetry: "Ongera ugerageze",
    offlineNote: "Nta interineti.",
  },
};
