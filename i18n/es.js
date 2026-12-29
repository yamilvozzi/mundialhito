// ── DICCIONARIO: ESPAÑOL ───────────────────────────────
// Idioma base y fallback de la aplicación: si una clave no existe en el
// idioma activo, el motor (i18n.js) siempre cae acá.
// Organizado por pantalla/módulo; conservar las mismas claves y parámetros
// en todos los idiomas y en template.js. Verificación: npm test.
I18N.registrarIdioma('es', {
  persistence: {
    saving: 'Guardando…',
    saved: 'Guardado',
    error: 'No se guardaron los cambios. No cierres esta pestaña.',
    sessionEnded: 'La sesión terminó con cambios sin confirmar. Volvé a ingresar y revisá tus últimos datos.',
    logoutError: 'No se pudo cerrar la sesión. Volvé a intentar.'
  },
  common: {
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    confirm: 'Confirmar',
    menu: 'Menú'
  },
  login: {
    startupError: 'No pudimos iniciar la aplicación. Revisá tu conexión y reintentá.',
    loadError: 'No pudimos cargar tus datos. Reintentá para continuar.',
    retryLoad: 'Reintentar',
    subtitle: 'Tracker personal',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Contraseña',
    signIn: 'Ingresar',
    separator: 'o',
    createAccount: 'Crear cuenta nueva',
    continueWithGoogle: 'Continuar con Google',
    fillCredentials: 'Completá email y contraseña.',
    signingIn: 'Ingresando...',
    emailNotConfirmed: 'Confirmá tu email antes de ingresar.',
    invalidCredentials: 'Email o contraseña incorrectos.',
    passwordMinLength: 'La contraseña debe tener al menos 6 caracteres.',
    creatingAccount: 'Creando cuenta...',
    signUpError: 'No se pudo crear la cuenta: {{message}}',
    accountCreated: '¡Cuenta creada! Revisá tu email para confirmarla.',
    connectingGoogle: 'Conectando...',
    googleError: 'Error al conectar con Google.'
  },
  country: {
    AR: 'Argentina', BR: 'Brasil', CL: 'Chile', UY: 'Uruguay',
    US: 'Estados Unidos', MX: 'México', ES: 'España', FR: 'Francia',
    IT: 'Italia', DE: 'Alemania', GB: 'Reino Unido', JP: 'Japón',
    KR: 'Corea del Sur', CN: 'China', CT: 'Cataluña'
  },
  config: {
    title: 'Configuración',
    subtitle: 'Preferencias de tu cuenta',
    profile: 'Perfil',
    name: 'Nombre',
    nameNotSet: 'Sin definir',
    nationality: 'Nacionalidad',
    language: 'Idioma',
    celebrations: 'Celebraciones',
    celebrationsActive: 'Celebraciones activas',
    sounds: 'Sonidos',
    sound: 'Sonido',
    volume: 'Volumen',
    nameModalTitle: 'Tu nombre',
    nameModalDesc: 'Es el nombre que se mostrará en la aplicación. No afecta tu cuenta ni el inicio de sesión.',
    namePlaceholder: 'Ej: Yamil',
    nationalityUpdated: 'Nacionalidad actualizada.',
    languageUpdated: 'Idioma actualizado.',
    personalTracker: 'Tracker personal',
    nameSaving: 'Guardando...',
    nameUpdated: 'Nombre actualizado.',
    nameRemoved: 'Nombre eliminado.'
  },
  nav: {
      mundialhito: 'Mundialhito',
      activity: 'Actividad',
      streaks: 'Rachas',
      archive: 'Archivar',
      history: 'Historial',
      streakHistory: 'Hist. Rachas',
      logout: 'Salir'
  },
  activity: {
    title: 'Actividad',
    subtitle: 'Plan e historial de partidos'
  },
  copas: {
      trophiesWon: 'Copas ganadas',
      trophiesShort: 'Copas'
  },
  stats: {
    sectionLabel: "Estadísticas generales",
      played: 'Jugados',
      won: 'Ganados',
      lost: 'Perdidos',
      drawn: 'Empatados',
      periodLabel: "Período estadístico",
      currentPeriod: "Actual",
      historicalPeriod: "Histórico",
      showPercentages: "Mostrar porcentajes",
      showCounts: "Mostrar cantidades"
  },
  phase: {
    name: {
      FG: 'Fase de Grupos',
      E8: 'Octavos de Final',
      E4: 'Cuartos de Final',
      SF: 'Semifinal',
      FINAL: 'Gran Final'
    },
    desc: {
      FG: 'Ganá 2 de los 3 partidos para clasificar.',
      E8: 'Partido único. Si perdés volvés a empezar.',
      E4: 'Partido único. Si perdés volvés a empezar.',
      SF: 'Partido único. Si perdés volvés a empezar.',
      FINAL: '¡La última batalla!'
    }
  },
  bracket: {
    final: "Final",
      r16: 'Octavos',
      qf: 'Cuartos',
      sf: 'Semi'
  },
  result: {
      sectionLabel: 'Registrar resultado',
    win: 'Victoria',
    draw: 'Empate',
    loss: 'Derrota',
      undo: 'Deshacer último partido',
      resetTournament: 'Reiniciar torneo',
      resetAll: 'Reiniciar todo',
      qualified: 'Clasificaste a Octavos ({{wins}}/3)',
      groupStageFailed: 'Fase de Grupos: {{wins}}/3. A empezar de nuevo.',
      advancedTo: 'Pasaste a {{phase}}',
      eliminated: 'Eliminado en {{phase}}. Volvés al inicio.',
      champion: '¡CAMPEÓN! Copa #{{n}} conquistada.',
      noUndo: 'No hay un partido disponible para deshacer.',
      invalidStats: "Las estadísticas guardadas están incompletas. No se registró el partido.",
      undoSuccess: 'Último partido deshecho.',
      groupDrawPenalty: '≈ Empate (penales) · P{{match}}/3',
      groupMatchWin: '✓ Victoria · P{{match}}/3',
      groupMatchLoss: '✗ Derrota · P{{match}}/3',
      resetTournamentConfirmTitle: 'Reiniciar torneo',
      resetTournamentConfirmBody: 'Se reinicia el torneo en curso. Se conservan las estadísticas generales, las copas, las rachas y el historial de partidos.',
      resetTournamentSuccess: 'Torneo reiniciado.',
      resetAllConfirmTitle: 'Reiniciar todo',
      resetAllConfirmBody: 'Se reinician el torneo en curso, las estadísticas generales y las copas. Se conservan las rachas, el plan, el historial de partidos, los archivos y las preferencias. Esta acción no se puede deshacer.',
      resetAllSuccess: 'Estadísticas generales, copas y torneo reiniciados.'
  },
  plan: {
      title: 'Plan de 10 partidos',
      matchNumber: 'Completados',
      renew: 'Renovar',
      matchHistory: 'Historial de partidos',
      showMore: 'Ver más',
      emptyHistory: 'Sin partidos registrados todavía.',
      renewed: 'Plan renovado: 0 de 10 completados',
    nextMatch: 'Próximo partido: {{number}}'
  },
  championModal: {
      title: 'Campeón del MundialHito',
      continue: 'Continuar'
  },
  coinModal: {
    flip: 'Tirar moneda',
      title: 'Definición por penales',
      subtitleInitial: 'Empate. Elegí cara o ceca antes de tirar.',
      subtitleChosen: 'Elegiste {{choice}}. Tocá la moneda.',
      heads: 'Cara',
      tails: 'Ceca',
      confirm: 'Confirmar resultado',
      resultOut: 'Salió {{result}} — ',
      resultWin: '¡Ganás!',
      resultLoss: 'Perdés'
  },
  rachas: {
    title: 'Rachas',
    subtitle: 'Récords personales',
    empty: 'Todavía no hay partidos registrados.<br>Jugá tu primer partido para empezar a ver tus rachas.',
    resultPercentages: 'Porcentajes de resultados',
    winStreak: 'Victorias consecutivas',
    lossStreak: 'Derrotas consecutivas',
    record: 'Récord',
    current: 'Actual',
    fastestCup: 'Copa más rápida',
    longestCup: 'Copa más larga',
    currentCampaign: 'Campaña actual',
    finals: 'Finales',
    played: 'Jugadas',
    won: 'Ganadas',
    lost: 'Perdidas',
    resetButton: 'Reiniciar rachas',
    resetConfirmTitle: 'Reiniciar rachas',
    resetConfirmBody: 'Vuelven a cero las rachas, las campañas de copa y los registros de finales. Se conservan las estadísticas generales y el historial de partidos.',
    resetSuccess: 'Rachas reiniciadas. Nuevo ciclo desde ahora.',
    archiveType: 'Rachas',
    archiveDescription: 'Guardá los récords de rachas y las estadísticas de finales de este período. El período actual sigue activo.',
    archivePlaceholder: 'Ej: Etapa 2025',
    archiveSaving: 'Guardando...',
    archiveError: 'Error al guardar. Intentá de nuevo.',
    archiveSuccess: 'Etapa "{{name}}" archivada.'
  }
,
  history: {
    title: 'Historial',
    subtitle: 'Temporadas archivadas',
    archivedOn: 'Archivado el {{date}}',
    loading: 'Cargando...',
    loadError: 'Error al cargar el historial.',
    empty: 'No hay temporadas archivadas todavía.<br>Usá la opción Archivar para guardar el progreso actual.',
    deleteTitle: 'Eliminar temporada',
    deleteConfirm: '¿Seguro que querés eliminarla? Esta acción no se puede deshacer.',
    deleteError: 'Error al eliminar.',
    deleteSuccess: 'Temporada eliminada.'
  },
  streakHistory: {
    title: 'Historial Rachas',
    subtitle: 'Etapas archivadas',
    wins: 'Victorias',
    losses: 'Derrotas',
    fastestCup: 'Copa rápida',
    longestCup: 'Copa larga',
    finals: 'Finales',
    won: 'Ganadas',
    lost: 'Perdidas',
    archivedOn: 'Archivado el {{date}}',
    loading: 'Cargando...',
    loadError: 'Error al cargar.',
    empty: 'No hay etapas archivadas todavía.<br>Usá "Archivar rachas" para guardar el estado actual.',
    deleteTitle: 'Eliminar etapa',
    deleteConfirm: '¿Seguro que querés eliminarla? Esta acción no se puede deshacer.',
    deleteError: 'Error al eliminar.',
    deleteSuccess: 'Etapa eliminada.'
  },
  archive: {
    title: 'Archivar',
    seasonType: 'Temporada',
    seasonDescription: 'Guardá las estadísticas generales y las copas actuales como temporada. Los datos activos se conservan.',
    seasonPlaceholder: 'Ej: Temporada 2026',
    saving: 'Guardando...',
    saveError: 'Error al guardar. Intentá de nuevo.',
    seasonArchived: 'Temporada "{{name}}" archivada.'
  }

});
