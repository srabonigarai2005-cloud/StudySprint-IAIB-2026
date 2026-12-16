import type { Language, RankId, StreamProfileId } from '../types/study';

export interface TranslationDictionary {
  brand: string;
  units: {
    hr: string;
    hrs: string;
    min: string;
    mins: string;
    day: string;
    days: string;
    session: string;
    sessions: string;
    xp: string;
    today: string;
    yesterday: string;
  };
  nav: {
    desktop: {
      dashboard: string;
      aim: string;
      log: string;
      search: string;
      more: string;
    };
    mobile: {
      dashboard: string;
      aim: string;
      log: string;
      search: string;
      more: string;
    };
    quickLogCta: string;
  };
  header: {
    streakLabel: string;
    streakAtRisk: string;
    xpLabel: string;
    xpRuleToggleAria: string;
    xpRuleHint: string;
    rankLabel: string;
    nextRankHint: (remainingXp: number, nextRank: string) => string;
    maxRankHint: string;
    lightMode: string;
    darkMode: string;
    switchThemeAria: string;
  };
  ranks: Record<RankId, string>;
  streams: {
    title: string;
    subtitle: string;
    onboardingTitle: string;
    onboardingSub: string;
    skipBtn: string;
    applyBtn: string;
    managerTitle: string;
    managerSub: string;
    toggleSubjectsLabel: string;
    customSubjectsLabel: string;
    addCustomPlaceholder: string;
    addCustomBtn: string;
    removeCustomAria: (name: string) => string;
    errorCustomEmpty: string;
    errorCustomDuplicate: string;
    activeCount: (count: number) => string;
    profiles: Record<StreamProfileId, { name: string; desc: string }>;
  };
  sampleBanner: {
    text: string;
    resetAction: string;
    dismiss: string;
  };
  reminderBanner: {
    duePrefix: string;
    overdueMessage: (subject: string, time: string) => string;
    snooze15: string;
    markDone: string;
    logNow: string;
    dismiss: string;
  };
  common: {
    edit: string;
    delete: string;
    save: string;
    update: string;
    cancel: string;
    confirm: string;
    add: string;
    clear: string;
    reset: string;
    close: string;
    logAction: string;
    noneYet: string;
    noTopic: string;
    topicPrefix: string;
    confidenceShort: (val: number | string) => string;
    confirmDeletePrompt: string;
  };
  dashboard: {
    title7d: string;
    title30d: string;
    titleToday: string;
    titleYesterday: string;
    titlePickedDate: (dateLabel: string) => string;
    rollingNote: string;
    singleDayNote: string;
    rangeToday: string;
    rangeYesterday: string;
    rangePickDate: string;
    range7d: string;
    range30d: string;
    pickDateLabel: string;
    prevDayAria: string;
    nextDayAria: string;
    view7d: string;
    view30d: string;
    targetLabel: string;
    actualLabel: string;
    remainingLabel: string;
    exceededLabel: string;
    todayProgressLabel: string;
    noTargetSet: string;
    setAimLink: string;
    completeSuffix: string;
    quickFocusTimer: string;
    quickAiCoach: string;
    logStudyBtn: string;
    quickStart: {
      title: string;
      subtitle: string;
      logFirstBtn: string;
      loadDemoBtn: string;
    };
    weeklyGoal: {
      label: string;
      createBtn: string;
      editBtn: string;
      createTitle: string;
      editTitle: string;
      placeholder: string;
      saveBtn: string;
      errorInvalid: string;
      preview: (mins: number, avgDailyHrs: string) => string;
      softCapHint: (dailyHrs: string, capHrs: number) => string;
    };
    kpi: {
      totalStudied7d: string;
      totalStudied30d: string;
      totalStudiedDay: (dateLabel: string) => string;
      weakestSubject: string;
      weakestHint: string;
      strongestSubject: string;
      strongestToday: string;
      strongestWindow7d: string;
      strongestWindow30d: string;
      remainingTarget: string;
      paceNeeded: (hrsPerDay: string) => string;
      paceDaysLeft: (hrsPerDay: string, days: number) => string;
      dueTodayPace: (hrs: string) => string;
      targetReached: string;
      avgConfidence: string;
      streakXpSub: (days: number, xp: number) => string;
    };
    charts: {
      aimVsActualTitle: string;
      aimVsActualSub: string;
      compareAimTab: string;
      actualStudyTab: string;
      barMode: string;
      doughnutMode: string;
      progressRingsMode: string;
      aimSeries: string;
      actualSeries: string;
      dailyTitle7d: string;
      dailyTitle30d: string;
      dailySub: string;
      confidenceTitle: string;
      confidenceSub: string;
      confidenceSeries: string;
      confidenceListTitle: string;
      hoursAxis: string;
      emptyChart: string;
      loadSampleCta: string;
      logFirstCta: string;
      sessionCountTip: (count: number) => string;
      selectedDetailsTitle: string;
      selectedDayTitle: string;
      tapBarHint: string;
      closeDetails: string;
      noAimSetShort: string;
      noAimShowingActual: string;
      aimCompletionPct: (pct: number) => string;
      aimSummary: (actualHrMin: string, aimHrMin: string) => string;
      surplusNote: (hrMin: string) => string;
      remainingNote: (hrMin: string) => string;
      subjectTimeTitle: string;
      subjectTimeSub: string;
      sharePctLabel: (pct: number) => string;
      breakdownTitle: string;
      colSubject: string;
      colAim: string;
      colActual: string;
      colDiff: string;
      colProgress: string;
      colRemaining: string;
      colConf: string;
      targetMetShort: string;
      hoursLeftShort: (hrs: string) => string;
      hoursAheadShort: (hrs: string) => string;
    };
    examCountdown: {
      title: string;
      subtitle: string;
      todayUrgent: string;
      urgentBadge: string;
      soonBadge: string;
      daysLeft: (days: number) => string;
      dhmLeft: (days: number, hours: number, mins: number) => string;
      dhmsLeft: (days: number, hours: number, mins: number, secs: number) => string;
      manageBtn: string;
      addExamBtn: string;
      emptyHint: string;
    };
    alerts: {
      title: string;
      subtitle: string;
      summaryGoingWell: string;
      summaryWeakest: string;
      summaryInactive: string;
      summaryNone: string;
      shortfallWeek: (hrs: string, mins: number) => string;
      shortfallMonth: (hrs: string, mins: number) => string;
      shortfallDay: (hrs: string, mins: number) => string;
      noTargetAlert: string;
      praiseWeek: (actualHrs: string, targetHrs: string) => string;
      praiseMonth: (actualHrs: string, targetHrs: string) => string;
      praiseDay: (actualHrs: string, targetHrs: string) => string;
      dueReminderAlert: (subject: string, time: string) => string;
      goalReachedPrompt: (actualHrs: string, targetHrs: string) => string;
      weakestFocusMsg: (subject: string, conf: string, hrMin: string) => string;
      tagReminder: string;
      tagGoal: string;
      tagOnTrack: string;
      tagOverdue: string;
      tagUnstudied: string;
      tagCoach: string;
      tagWeakest: string;
      actionLogBtn: string;
      actionTimerBtn: string;
      actionEditGoalBtn: string;
      overdueAlertMsg: (subject: string, days: number | null, lastDate: string | null, conf: string | null) => string;
      dateUnstudiedAlertMsg: (subject: string, dateLabel: string) => string;
      recencyTitle: string;
      recencyToday: string;
      recencyYesterday: string;
      recencyDaysAgo: (days: number) => string;
      recencyDue: string;
      recencyUrgent: string;
      recencyNever: string;
      neverShort: string;
      noActiveAlerts: string;
    };
  };
  aim: {
    title: string;
    subtitle: string;
    weeklyGoalTitle: string;
    weeklyGoalSub: string;
    weeklyGoalUnset: string;
    streamToggleTitle: string;
    streamShowBtn: string;
    streamHideBtn: string;
    directSubjectsSub: string;
    scopeAll: string;
    scope7d: string;
    scope30d: string;
    scopeNoteAll: string;
    scopeNote7d: string;
    scopeNote30d: string;
    subjectSectionTitle: string;
    subjectSectionSub: string;
    topicSectionTitle: string;
    topicSectionSub: string;
    unifiedFormTitle: string;
    unifiedFormEditTitle: string;
    unifiedFormSub: string;
    addUnifiedAimBtn: string;
    updateUnifiedAimBtn: string;
    quickPickSubjectLabel: string;
    selectSubject: string;
    targetHoursLabel: string;
    targetHoursPlaceholder: string;
    hoursFieldLabel: string;
    minutesFieldLabel: string;
    hoursPlaceholder: string;
    minutesPlaceholder: string;
    liveTotalPreview: (hrMin: string, decHrs: string, totalMins: number) => string;
    optionalDatesLabel: string;
    fromDateLabel: string;
    toDateLabel: string;
    singleDateHint: string;
    generalScopeTag: string;
    clearDatesBtn: string;
    topicNameLabel: string;
    topicNamePlaceholder: string;
    topicOptionalPlaceholder: string;
    topicOptionalHint: string;
    addSubjectAimBtn: string;
    updateSubjectAimBtn: string;
    addTopicAimBtn: string;
    updateTopicAimBtn: string;
    aimListTitle: string;
    filterAllAims: string;
    filterSubjectAims: string;
    filterTopicAims: string;
    subjectAimBadge: string;
    topicAimBadge: string;
    aimLabel: string;
    actualLabel: string;
    remainingLabel: string;
    surplusLabel: string;
    statusNotStarted: string;
    statusInProgress: string;
    statusCompleted: string;
    emptySubjectAims: string;
    emptyTopicAims: string;
    emptyAllAims: string;
    exactMatchNote: string;
    groupToday: string;
    groupUpcoming: string;
    groupPast: string;
    groupGeneral: string;
    pastExceeded: string;
    pastCompleted: string;
    pastMissed: string;
    setReminderBtn: string;
    topicSuggestionsLabel: string;
    paceWarningTitle: string;
    paceWarningBody: (dailyHrs: string, capHrs: number) => string;
    paceConfirmSaveBtn: string;
    paceAdjustBtn: string;
    errors: {
      subjectRequired: string;
      targetPositive: string;
      targetWholeNonNeg: string;
      dateOrderInvalid: string;
      subjectAimDuplicate: string;
      topicRequired: string;
      topicAimDuplicate: string;
    };
  };
  log: {
    heading: string;
    subheading: string;
    editingBanner: (subject: string, date: string) => string;
    cancelEdit: string;
    dateLabel: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    topicLabel: string;
    optionalTag: string;
    topicPlaceholder: string;
    durationLabel: string;
    hoursLabel: string;
    minutesFieldLabel: string;
    hoursPlaceholder: string;
    minutesPlaceholder: string;
    liveConversion: (hrMin: string, totalMins: number, decHrs: string) => string;
    quickMinutesLabel: string;
    confidenceLabel: string;
    confidenceLevels: Record<1 | 2 | 3 | 4 | 5, string>;
    submitBtn: string;
    updateBtn: string;
    savedHeading: string;
    savedCount: (count: number) => string;
    dateGroupCount: (hrs: string, count: number) => string;
    todayEmptyGroup: string;
    emptyList: string;
    duplicateAllowCheck: string;
    undoDeleteBanner: (subject: string, mins: number) => string;
    undoDeleteCountdown: (seconds: number) => string;
    undoDeleteBtn: string;
    errors: {
      dateRequired: string;
      dateInvalid: string;
      dateFuture: string;
      subjectRequired: string;
      minutesRequired: string;
      minutesInteger: string;
      minutesRange: string;
      confidenceRequired: string;
      duplicateEntry: string;
    };
  };
  search: {
    title: string;
    subtitle: string;
    presets: {
      '7d': string;
      '30d': string;
      '1y': string;
      '5y': string;
      all: string;
    };
    keywordLabel: string;
    keywordPlaceholder: string;
    subjectLabel: string;
    allSubjects: string;
    confidenceLabel: string;
    allConfidence: string;
    fromDateLabel: string;
    toDateLabel: string;
    clearFilters: string;
    summaryRecords: string;
    summaryTotalTime: string;
    summaryAvgConfidence: string;
    emptyNoData: string;
    emptyNoMatches: string;
    logFirstBtn: string;
    dateOrderError: string;
  };
  more: {
    title: string;
    subtitle: string;
    sections: {
      timer: string;
      coach: string;
      exams: string;
      reminders: string;
      stream: string;
      data: string;
    };
    timer: {
      title: string;
      subtitle: string;
      stopwatch: string;
      pomodoro: string;
      deepFocus: string;
      custom: string;
      customMinsLabel: string;
      customFormatPreview: (hrMin: string, mins: number) => string;
      subjectTagLabel: string;
      subjectTagNone: string;
      start: string;
      pauseBreak: string;
      resume: string;
      reset: string;
      breakElapsedLabel: (clock: string) => string;
      totalBreakNote: (hrMin: string) => string;
      sendToLog: (mins: number) => string;
      sendToLogDisabled: string;
      elapsedLabel: string;
      remainingLabel: string;
      completedNote: string;
      backgroundAccurateNote: string;
    };
    coach: {
      title: string;
      subtitle: string;
      emptyPrompt: string;
      nextStepLabel: string;
      nextStepAction: (subject: string, topic: string | undefined, hrMin: string, mins: number) => string;
      nextStepReasonOverdue: (days: number) => string;
      nextStepReasonWeakest: (conf: string) => string;
      nextStepReasonTopic: (pct: number, remHrMin: string) => string;
      nextStepReasonExam: (examName: string, days: number) => string;
      nextStepReasonSteady: string;
      startTimerCta: string;
      logStepCta: string;
      yesterdayNote: (hrsMin: string) => string;
      unstudiedListNote: (names: string, extraCount: number) => string;
      todayVsAvgTitle: string;
      todayHigher: (todayHrs: string, avgHrs: string, diffMins: number) => string;
      todayLower: (todayHrs: string, avgHrs: string, diffMins: number) => string;
      todayEqual: (todayHrs: string) => string;
      todayZero: (avgHrs: string) => string;
      sevenDayAvgLabel: (hrMin: string) => string;
      activeDayAvgLabel: (hrMin: string, activeDays: number) => string;
      weakestTitle: string;
      weakestBody: (subject: string, conf: string, hrs: string, recMins: number) => string;
      strongestTitle: string;
      strongestBody: (subject: string, conf: string, hrs: string) => string;
      inactiveTitle: string;
      inactiveBody: (list: string, neverCount: number) => string;
      inactiveClear: (neverCount: number) => string;
      targetTitle: string;
      targetBody: (hrs: string, mins: number, reason: string) => string;
      reasonRemaining: (remHrs: string) => string;
      reasonExam: (examName: string, days: number) => string;
      reasonSteady: string;
      topicTitle: string;
      topicBody: (topic: string, subject: string, remMins: number, pct: number) => string;
      summaryHoursLabel: string;
      summaryConfLabel: string;
      summaryWeakStrongLabel: string;
      summaryProgressLabel: string;
      summaryTodayWeekMeta: (todayHrMin: string, weekHrMin: string) => string;
      summaryTotalSub: (sessions: number, days: number) => string;
      summaryStrongWeakMeta: (strongText: string, weakText: string) => string;
      summaryProgressMeta: (completed: number, total: number) => string;
      qaTitle: string;
      qaSubtitle: string;
      qaPlaceholder: string;
      qaAskBtn: string;
      qaSuggestedLabel: string;
      qaClearBtn: string;
      qaYouLabel: string;
      qaCoachLabel: string;
      qaQuickStartTimer: string;
      qaQuickLog: string;
      voiceMicAria: string;
      voiceListening: string;
      voiceUnsupported: string;
      voiceError: string;
      unstudiedTag: string;
      shareTitle: string;
      shareSubtitle: string;
      trendTitle: string;
      trendDirImproving: string;
      trendDirDeclining: string;
      trendDirSteady: string;
      trendInsufficient: string;
      trendOverallSummary: (earlier: string, recent: string, delta: string) => string;
      recoveryTitle: string;
      recoveryStreakRisk: string;
      recoveryShortfallSummary: (
        shortfallHrMin: string,
        sessionsPerDay: number,
        blockMins: number,
        days: number,
      ) => string;
      recoveryOnTrack: string;
      recoveryNoWeeklyGoal: string;
      recoveryTodayDeficit: (hrMin: string) => string;
      recoveryReasonOverdue: (days: number) => string;
      recoveryReasonLowConf: (conf: string) => string;
      recoveryReasonUnderAim: string;
      recoveryTimerBtn: string;
    };
    exams: {
      title: string;
      subtitle: string;
      nameLabel: string;
      namePlaceholder: string;
      dateLabel: string;
      addBtn: string;
      todayBadge: string;
      daysLeft: (days: number) => string;
      dhmLeft: (days: number, hours: number, mins: number) => string;
      dhmsLeft: (days: number, hours: number, mins: number, secs: number) => string;
      daysAgo: (days: number) => string;
      empty: string;
      errorName: string;
      errorDate: string;
    };
    reminders: {
      title: string;
      subtitle: string;
      subjectLabel: string;
      noteLabel: string;
      notePlaceholder: string;
      dateLabel: string;
      timeLabel: string;
      repeatLabel: string;
      repeatOptions: Record<'0' | '15' | '30' | '60', string>;
      snoozedBadge: string;
      addBtn: string;
      statusDue: string;
      statusMissedDue: string;
      statusUpNextToday: string;
      statusUpcoming: string;
      statusDone: string;
      dueMissedHeading: string;
      upNextTodayHeading: string;
      upcomingHeading: string;
      activeScheduledHeading: string;
      completedHeading: string;
      quickPresetsLabel: string;
      presetToday: string;
      presetTomorrow: string;
      savedConfirm: (subject: string, dateLabel: string, time: string) => string;
      logNowBtn: string;
      markDone: string;
      markUndone: string;
      empty: string;
      errorDateTime: string;
      browserNotifTitle: string;
      browserNotifSub: string;
      browserNotifStatusGranted: string;
      browserNotifStatusDenied: string;
      browserNotifStatusDefault: string;
      browserNotifStatusUnsupported: string;
      browserNotifEnableBtn: string;
      browserNotifDisableBtn: string;
      browserNotifTestBtn: string;
      browserNotifEnabledMsg: string;
      browserNotifDeniedMsg: string;
      browserNotifUnsupportedMsg: string;
      iframeNotice: string;
    };
    prefs: {
      title: string;
      subtitle: string;
      dailyCapLabel: string;
      dailyCapHint: (weeklyHrs: number) => string;
      saveCapBtn: string;
    };
    data: {
      title: string;
      subtitle: string;
      themeLabel: string;
      languageLabel: string;
      exportJson: string;
      importJson: string;
      exportCsv: string;
      printSummary: string;
      loadSample: string;
      resetAll: string;
      confirmLoadSample: string;
      confirmResetAll: string;
      localOnlyNote: string;
      dangerZoneTitle: string;
      dangerZoneSubtitle: string;
      resetAckLabel: string;
      confirmResetBtn: string;
      undoResetBtn: string;
      undoResetMeta: (sessionCount: number, savedTime: string) => string;
      undoBannerText: (sessionCount: number) => string;
      dismissBanner: string;
    };
  };
  toasts: {
    sessionAdded: (subject: string, mins: number) => string;
    sessionUpdated: string;
    sessionDeleted: string;
    streamUpdated: (streamName: string) => string;
    prefsSaved: string;
    customSubjectAdded: (name: string) => string;
    customSubjectRemoved: (name: string) => string;
    subjectAimSaved: string;
    subjectAimUpdated: string;
    subjectAimDeleted: string;
    topicAimSaved: string;
    topicAimUpdated: string;
    topicAimDeleted: string;
    timerSent: (mins: number) => string;
    timerSentRoundedMin: string;
    timerDone: string;
    examAdded: string;
    examDeleted: string;
    reminderAdded: string;
    reminderUpdated: string;
    reminderSnoozed: string;
    reminderDeleted: string;
    jsonExported: string;
    jsonImported: (count: number) => string;
    jsonImportFailed: string;
    csvExported: string;
    sampleLoaded: string;
    dataReset: string;
    resetRestored: string;
    testNotificationSent: string;
    testNotificationBlocked: string;
    browserNotificationsOn: string;
    browserNotificationsOff: string;
    sessionRestored: (subject: string, mins: number) => string;
    weeklyGoalSaved: (hrs: number) => string;
    weeklyGoalCleared: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    brand: 'StudySprint',
    units: {
      hr: 'hr',
      hrs: 'hrs',
      min: 'min',
      mins: 'mins',
      day: 'day',
      days: 'days',
      session: 'session',
      sessions: 'sessions',
      xp: 'XP',
      today: 'Today',
      yesterday: 'Yesterday',
    },
    nav: {
      desktop: {
        dashboard: 'Dashboard',
        aim: 'Aim',
        log: 'Log Actual Study Hours',
        search: 'Search & Analyze',
        more: 'More',
      },
      mobile: {
        dashboard: 'Home',
        aim: 'Aim',
        log: 'Log',
        search: 'Search',
        more: 'More',
      },
      quickLogCta: 'Log Study',
    },
    header: {
      streakLabel: 'Streak',
      streakAtRisk: 'Streak at risk — log today',
      xpLabel: 'Points',
      xpRuleToggleAria: 'How XP and Streak work',
      xpRuleHint: '+5 XP per logged session/subject · -5 XP per missed scheduled day.',
      rankLabel: 'Rank',
      nextRankHint: (remainingXp, nextRank) => `${remainingXp} XP to ${nextRank}`,
      maxRankHint: 'Top rank reached',
      lightMode: 'Light',
      darkMode: 'Dark',
      switchThemeAria: 'Toggle color theme',
    },
    ranks: {
      beginner: 'Beginner',
      learner: 'Learner',
      scholar: 'Scholar',
      sprinter: 'Sprinter',
      master: 'Master',
    },
    streams: {
      title: 'Academic Stream & Subjects',
      subtitle: 'Keep dropdowns, charts, and alerts focused on the subjects you actually study.',
      onboardingTitle: 'Choose your study stream',
      onboardingSub: 'Pick a preset to filter out unrelated subjects across charts and coaching alerts, or customize anytime in More.',
      skipBtn: 'Keep PCMB default',
      applyBtn: 'Apply Stream',
      managerTitle: 'Stream & Subject Manager',
      managerSub: 'Switch your preset stream or toggle individual subjects without deleting past study logs.',
      toggleSubjectsLabel: 'Active subjects (click to toggle on/off)',
      customSubjectsLabel: 'Custom subjects',
      addCustomPlaceholder: 'e.g. Sanskrit, Statistics',
      addCustomBtn: 'Add subject',
      removeCustomAria: (name) => `Remove custom subject ${name}`,
      errorCustomEmpty: 'Enter a subject name.',
      errorCustomDuplicate: 'That subject already exists.',
      activeCount: (count) => `${count} active subjects`,
      profiles: {
        pcmb: { name: 'Science (PCMB)', desc: 'Math, Physics, Chemistry, Biology, English, Bengali, CS' },
        pcm: { name: 'Science (PCM)', desc: 'Math, Physics, Chemistry, English, Bengali, CS' },
        commerce: { name: 'Commerce', desc: 'Accountancy, Economics, Math, English, Bengali, CS' },
        humanities: { name: 'Humanities', desc: 'History, Geography, Economics, English, Bengali' },
        custom: { name: 'Custom / All', desc: 'Show all subjects and customize freely' },
      },
    },
    sampleBanner: {
      text: 'Realistic multi-day PCMB demo data is loaded (weekly target, past/upcoming aims & balanced alerts).',
      resetAction: 'Start empty',
      dismiss: 'Dismiss',
    },
    reminderBanner: {
      duePrefix: 'Overdue Reminder:',
      overdueMessage: (subject, time) =>
        `Overdue Reminder: ${subject} (${time}) hasn't been logged yet!`,
      snooze15: 'Snooze 15m',
      markDone: 'Mark Done',
      logNow: 'Log Now',
      dismiss: 'Dismiss',
    },
    common: {
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save',
      update: 'Update',
      cancel: 'Cancel',
      confirm: 'Confirm',
      add: 'Add',
      clear: 'Clear',
      reset: 'Reset',
      close: 'Close',
      logAction: 'Log',
      noneYet: 'None yet',
      noTopic: 'General study',
      topicPrefix: 'Topic:',
      confidenceShort: (val) => `${val}/5 conf.`,
      confirmDeletePrompt: 'Delete?',
    },
    dashboard: {
      title7d: 'This Week (Last 7 Days)',
      title30d: 'Last 30 Days',
      titleToday: 'Today',
      titleYesterday: 'Yesterday',
      titlePickedDate: (dateLabel) => dateLabel,
      rollingNote: 'Rolling logged history ending today against your active targets and weekly goal.',
      singleDayNote: 'Exact single-day comparison of this date’s aims against actual logged hours.',
      rangeToday: 'Today',
      rangeYesterday: 'Yesterday',
      rangePickDate: 'Pick Date',
      range7d: 'Last 7 Days',
      range30d: 'Last 30 Days',
      pickDateLabel: 'Select date',
      prevDayAria: 'Previous day',
      nextDayAria: 'Next day',
      view7d: '7-Day',
      view30d: '30-Day',
      targetLabel: 'Target',
      actualLabel: 'Actual studied',
      remainingLabel: 'Remaining',
      exceededLabel: 'Ahead of target',
      todayProgressLabel: "Today's progress",
      noTargetSet: 'No target set',
      setAimLink: 'Set in Aim',
      completeSuffix: 'complete',
      quickFocusTimer: 'Focus Timer',
      quickAiCoach: 'Ask Coach',
      logStudyBtn: '+ Log Study',
      quickStart: {
        title: 'Welcome to StudySprint — ready for your first sprint',
        subtitle: 'Start completely blank with your first study session, or load realistic demo data to explore analytics right away.',
        logFirstBtn: '+ Log Study',
        loadDemoBtn: 'Load Realistic Demo Data',
      },
      weeklyGoal: {
        label: 'Weekly Goal',
        createBtn: 'Set Weekly Goal',
        editBtn: 'Edit Goal',
        createTitle: 'Create Weekly Study Goal (hours)',
        editTitle: 'Edit Weekly Study Goal (hours)',
        placeholder: 'e.g. 40',
        saveBtn: 'Save Goal',
        errorInvalid: 'Enter a valid weekly goal between 0.5 and 168 hours.',
        preview: (mins, avgDailyHrs) => `${mins} mins · ~${avgDailyHrs} hrs/day`,
        softCapHint: (dailyHrs, capHrs) =>
          `Heads up: ~${dailyHrs} hrs/day exceeds your ${capHrs} hrs/day soft guideline.`,
      },
      kpi: {
        totalStudied7d: 'Total studied (Last 7 Days)',
        totalStudied30d: 'Total studied (Last 30 Days)',
        totalStudiedDay: (dateLabel) => `Total studied (${dateLabel})`,
        weakestSubject: 'Weakest subject',
        weakestHint: 'Lowest avg confidence (tie: fewest mins)',
        strongestSubject: 'Strongest subject',
        strongestToday: 'Today',
        strongestWindow7d: '7-Day',
        strongestWindow30d: '30-Day',
        remainingTarget: 'Remaining target',
        paceNeeded: (hrsPerDay) => `${hrsPerDay} hrs/day pace`,
        paceDaysLeft: (hrsPerDay, days) => `${hrsPerDay} hrs/day pace (${days}d left)`,
        dueTodayPace: (hrs) => `Due today: ${hrs} hrs`,
        targetReached: 'Target reached',
        avgConfidence: 'Average confidence',
        streakXpSub: (days, xp) => `${days}d streak · ${xp} XP`,
      },
      charts: {
        aimVsActualTitle: 'Aim vs. Actual',
        aimVsActualSub: 'Unique active aims compared to executed hours in the selected view.',
        compareAimTab: 'Aim vs. Actual',
        actualStudyTab: 'Actual Study',
        barMode: 'Bars',
        doughnutMode: 'Circle',
        progressRingsMode: 'Progress Rings',
        aimSeries: 'Aim',
        actualSeries: 'Actual',
        dailyTitle7d: 'Daily Study Activity (Last 7 Days)',
        dailyTitle30d: 'Daily Study Activity (Last 30 Days)',
        dailySub: 'Completed hours logged per calendar day including today.',
        confidenceTitle: 'Average Confidence by Subject',
        confidenceSub: 'Tap any bar to inspect full subject details without tooltip overlap.',
        confidenceSeries: 'Avg confidence',
        confidenceListTitle: 'Subject Confidence Scores (1–5)',
        hoursAxis: 'Hours',
        emptyChart: 'Log a study session or load demo data to inspect this chart.',
        loadSampleCta: 'Load demo data',
        logFirstCta: '+ Log Study',
        sessionCountTip: (count) => `${count} ${count === 1 ? 'session' : 'sessions'}`,
        selectedDetailsTitle: 'Selected Subject Details',
        selectedDayTitle: 'Selected Day Details',
        tapBarHint: 'Tap a bar to view exact hours, aim, and completion below.',
        closeDetails: 'Close details',
        noAimSetShort: 'No aim set',
        noAimShowingActual: 'No aim set — showing actual study hours',
        aimCompletionPct: (pct) => `${pct}% of aim`,
        aimSummary: (actualHrMin, aimHrMin) => `${actualHrMin} / ${aimHrMin}`,
        surplusNote: (hrMin) => `+${hrMin} ahead`,
        remainingNote: (hrMin) => `${hrMin} left`,
        subjectTimeTitle: 'Subject-Wise Study Time',
        subjectTimeSub: 'Share of total logged hours across subjects in this window. Tap a bar for details.',
        sharePctLabel: (pct) => `${pct}% share`,
        breakdownTitle: 'Subject Breakdown',
        colSubject: 'Subject',
        colAim: 'Aim',
        colActual: 'Actual',
        colDiff: 'Diff',
        colProgress: 'Aim vs. Actual',
        colRemaining: 'Remaining',
        colConf: 'Confidence',
        targetMetShort: 'Met',
        hoursLeftShort: (hrs) => `${hrs}h left`,
        hoursAheadShort: (hrs) => `+${hrs}h ahead`,
      },
      examCountdown: {
        title: 'Exam Countdown',
        subtitle: 'Live second-by-second countdown to upcoming test dates with urgency highlights.',
        todayUrgent: 'Today · Exam day · Final review',
        urgentBadge: 'Urgent (<= 7d) · Revise now',
        soonBadge: 'Approaching (<= 30d) · Plan revision',
        daysLeft: (days) => `${days} ${days === 1 ? 'day' : 'days'} left`,
        dhmLeft: (days, hours, mins) => `${days}d ${hours}h ${mins}m left`,
        dhmsLeft: (days, hours, mins, secs) =>
          `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s left`,
        manageBtn: 'Manage exams',
        addExamBtn: 'Add exam date',
        emptyHint: 'No upcoming exams set yet — add your test date to track countdown urgency.',
      },
      alerts: {
        title: 'Smart Alerts & Actionable Coach',
        subtitle: 'Up to 4 highest-priority alerts — reminders, inactive gaps, weekly pacing, and weakest focus.',
        summaryGoingWell: 'Going well',
        summaryWeakest: 'Weakest subject',
        summaryInactive: 'Not studied 2+ days',
        summaryNone: 'None right now',
        shortfallWeek: (hrs, mins) =>
          `You're ${hrs} hours short of this week's target (${mins} mins).`,
        shortfallMonth: (hrs, mins) =>
          `You're ${hrs} hours short of your 30-day target (${mins} mins).`,
        shortfallDay: (hrs, mins) =>
          `${hrs} hours (${mins} mins) remaining to complete this date's target.`,
        noTargetAlert: 'No study target set yet. Set a Weekly Goal above or add subject aims in the Aim tab.',
        praiseWeek: (actualHrs, targetHrs) =>
          `Great momentum — you hit ${actualHrs} hrs this week and met your ${targetHrs} hr target.`,
        praiseMonth: (actualHrs, targetHrs) =>
          `Strong consistency — you logged ${actualHrs} hrs and reached your ${targetHrs} hr 30-day target.`,
        praiseDay: (actualHrs, targetHrs) =>
          `Day target hit — ${actualHrs} hrs logged against ${targetHrs} hrs aimed.`,
        dueReminderAlert: (subject, time) =>
          `Reminder due (${time}): ${subject} has 0 sessions logged today — start a sprint or mark done.`,
        goalReachedPrompt: (actualHrs, targetHrs) =>
          `Weekly goal reached (${actualHrs} / ${targetHrs} hrs)! Keep momentum or raise next week's goal.`,
        weakestFocusMsg: (subject, conf, hrMin) =>
          `${subject} is your weakest subject (${conf}/5 conf across ${hrMin}) — run a focus timer or log a practice session.`,
        tagReminder: 'Due reminder',
        tagGoal: 'Target gap',
        tagOnTrack: 'Goal reached',
        tagOverdue: 'Revise',
        tagUnstudied: 'Unstudied',
        tagCoach: 'Coach tip',
        tagWeakest: 'Weakest',
        actionLogBtn: '+ Log',
        actionTimerBtn: 'Focus Timer',
        actionEditGoalBtn: 'Edit Goal',
        overdueAlertMsg: (subject, days, lastDate, conf) =>
          days === null || !lastDate
            ? `${subject} has 0 sessions logged yet — start your first session.`
            : days === 2
              ? `Revise ${subject} soon — 2d gap since ${lastDate}${conf ? ` (${conf}/5 conf)` : ''}.`
              : `Revise ${subject} first — ${days}d gap since ${lastDate}${conf ? ` (${conf}/5 conf)` : ''}.`,
        dateUnstudiedAlertMsg: (subject, dateLabel) =>
          `No study logged for ${subject} on ${dateLabel} — schedule extra time next.`,
        recencyTitle: 'Subject Recency Tracker',
        recencyToday: 'Today',
        recencyYesterday: '1d ago',
        recencyDaysAgo: (days) => `${days}d ago`,
        recencyDue: '2d gap · Plan soon',
        recencyUrgent: '3+d gap · Revise first',
        recencyNever: '0h · Log first',
        neverShort: '0h',
        noActiveAlerts: 'Everything looks balanced — log a session or set an aim to unlock live coaching.',
      },
    },
    aim: {
      title: 'Subject & Topic Aims',
      subtitle: 'Set weekly, subject, and topic targets — and track progress against actual logged hours.',
      weeklyGoalTitle: '7-Day Weekly Study Goal',
      weeklyGoalSub: 'Syncs directly with your Home dashboard remaining target and daily recovery pace.',
      weeklyGoalUnset: 'No weekly study goal set yet — pick a quick preset or type custom hours.',
      streamToggleTitle: 'My Active Subjects & Stream',
      streamShowBtn: 'Customize subjects',
      streamHideBtn: 'Hide',
      directSubjectsSub: 'Click any subject to include or exclude it immediately, pick a stream preset, or add a custom subject.',
      scopeAll: 'All Time',
      scope7d: 'Last 7 Days',
      scope30d: 'Last 30 Days',
      scopeNoteAll: 'Comparing general aims against all saved sessions; dated aims strictly use their date window.',
      scopeNote7d: 'Comparing general aims against the last 7 days; dated aims strictly use their date window.',
      scopeNote30d: 'Comparing general aims against the last 30 days; dated aims strictly use their date window.',
      subjectSectionTitle: 'Subject Aims',
      subjectSectionSub: 'Target hours per subject, neatly grouped by Today, Upcoming, Past, and General.',
      topicSectionTitle: 'Topic Aims',
      topicSectionSub: 'Target minutes or hours for specific topics.',
      unifiedFormTitle: 'Add Aim',
      unifiedFormEditTitle: 'Edit Aim',
      unifiedFormSub: 'Pick a subject, optionally add a topic (or leave blank for an overall subject aim), enter Hours & Minutes, and set optional dates.',
      addUnifiedAimBtn: 'Add Aim',
      updateUnifiedAimBtn: 'Update Aim',
      quickPickSubjectLabel: 'Active subjects:',
      selectSubject: 'Select a subject',
      targetHoursLabel: 'Target hours',
      targetHoursPlaceholder: 'e.g. 6',
      hoursFieldLabel: 'Hours',
      minutesFieldLabel: 'Minutes',
      hoursPlaceholder: '0',
      minutesPlaceholder: '45',
      liveTotalPreview: (hrMin, decHrs, totalMins) =>
        `Total: ${hrMin} (${decHrs} hrs · ${totalMins} mins)`,
      optionalDatesLabel: 'Optional date or date range',
      fromDateLabel: 'From date',
      toDateLabel: 'To date',
      singleDateHint: 'Leave both empty for general scope, or set From date only for a single day.',
      generalScopeTag: 'General scope',
      clearDatesBtn: 'Clear dates',
      topicNameLabel: 'Topic',
      topicNamePlaceholder: 'e.g. Logarithm',
      topicOptionalPlaceholder: 'e.g. Logarithm (leave blank for subject aim)',
      topicOptionalHint: 'Optional — blank creates a general subject aim; filling a topic tracks exact topic progress ("Log" never matches "Logarithm").',
      addSubjectAimBtn: 'Add Subject Aim',
      updateSubjectAimBtn: 'Update Subject Aim',
      addTopicAimBtn: 'Add Topic Aim',
      updateTopicAimBtn: 'Update Topic Aim',
      aimListTitle: 'Your Study Aims',
      filterAllAims: 'All',
      filterSubjectAims: 'Subject',
      filterTopicAims: 'Topic',
      subjectAimBadge: 'Subject Aim',
      topicAimBadge: 'Topic Aim',
      aimLabel: 'Aim',
      actualLabel: 'Actual',
      remainingLabel: 'Remaining',
      surplusLabel: 'Exceeded by',
      statusNotStarted: 'Not Started',
      statusInProgress: 'In Progress',
      statusCompleted: 'Completed',
      emptySubjectAims: 'No subject aims yet. Add hours and minutes above to track against actual study time.',
      emptyTopicAims: 'No topic aims yet. Example: Mathematics — Logarithm for 2 hrs 0 mins.',
      emptyAllAims: 'No aims yet. Use Add Aim above to create a subject or topic goal.',
      exactMatchNote: 'Topic matching is exact (trimmed, case-insensitive) so "Log" never matches "Logarithm".',
      groupToday: "Today's Aims",
      groupUpcoming: 'Upcoming & Date-Range Aims',
      groupPast: 'Past Aims',
      groupGeneral: 'General Aims (No Date)',
      pastExceeded: 'Exceeded',
      pastCompleted: 'Completed',
      pastMissed: 'Missed',
      setReminderBtn: 'Set Reminder',
      topicSuggestionsLabel: 'Logged topics:',
      paceWarningTitle: 'Ambitious daily target notice',
      paceWarningBody: (dailyHrs, capHrs) =>
        `This equals ~${dailyHrs} hrs/day, which exceeds your ${capHrs} hrs/day healthy study guideline. Adjust hours or confirm below to save.`,
      paceConfirmSaveBtn: 'Confirm & Save Aim',
      paceAdjustBtn: 'Adjust target',
      errors: {
        subjectRequired: 'Please select a subject.',
        targetPositive: 'Enter a total target greater than 0 minutes.',
        targetWholeNonNeg: 'Use whole non-negative numbers for hours and minutes.',
        dateOrderInvalid: 'To date must be on or after From date.',
        subjectAimDuplicate: 'An aim for this subject and date window already exists. Edit it below instead.',
        topicRequired: 'Please enter a topic name.',
        topicAimDuplicate: 'An aim for this exact subject, topic, and date window already exists. Edit it below instead.',
      },
    },
    log: {
      heading: 'Log Actual Study Hours',
      subheading: 'Record completed study time. Minutes and confidence start empty so every entry is deliberate.',
      editingBanner: (subject, date) => `Editing session: ${subject} · ${date}`,
      cancelEdit: 'Cancel edit',
      dateLabel: 'Date',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'Select a subject',
      topicLabel: 'Topic Studied',
      optionalTag: 'Optional',
      topicPlaceholder: 'e.g. Logarithm, Ray Optics',
      durationLabel: 'Study Time',
      hoursLabel: 'Hours',
      minutesFieldLabel: 'Minutes',
      hoursPlaceholder: '0',
      minutesPlaceholder: '45',
      liveConversion: (hrMin, totalMins, decHrs) => `${hrMin} = ${totalMins} mins (${decHrs} hrs)`,
      quickMinutesLabel: 'Quick select',
      confidenceLabel: 'Confidence (1 to 5)',
      confidenceLevels: {
        1: 'Very low',
        2: 'Low',
        3: 'Moderate',
        4: 'High',
        5: 'Mastered',
      },
      submitBtn: 'Save Study Session',
      updateBtn: 'Update Session',
      savedHeading: 'Saved Study Sessions',
      savedCount: (count) => `${count} ${count === 1 ? 'record' : 'records'} · grouped by date`,
      dateGroupCount: (hrs, count) => `${hrs} hrs · ${count} ${count === 1 ? 'session' : 'sessions'}`,
      todayEmptyGroup: '0 sessions logged today yet',
      emptyList: 'No study sessions saved yet. Fill the form above to record your first session.',
      duplicateAllowCheck: 'Save anyway (confirm intentional duplicate entry)',
      undoDeleteBanner: (subject, mins) => `Deleted ${subject} (${mins}m)`,
      undoDeleteCountdown: (seconds) => `Undo available for ${seconds}s`,
      undoDeleteBtn: 'Undo',
      errors: {
        dateRequired: 'Please choose a study date.',
        dateInvalid: 'Enter a valid calendar date.',
        dateFuture: 'Future dates are not allowed for actual logged study hours.',
        subjectRequired: 'Please select a subject.',
        minutesRequired: 'Please enter the hours or minutes studied.',
        minutesInteger: 'Use whole non-negative numbers for hours and minutes.',
        minutesRange: 'Total study time must be between 1 minute and 24 hours (1440 mins).',
        confidenceRequired: 'Please select your confidence level from 1 to 5.',
        duplicateEntry:
          'An identical session (same date, subject, topic, minutes, and confidence) is already saved. Tick the confirmation box below if this is a separate session.',
      },
    },
    search: {
      title: 'Data, Search & Analyze',
      subtitle: 'Filter your full multi-year study history by timeframe, subject, confidence, and topics.',
      presets: {
        '7d': '7 Days',
        '30d': '30 Days',
        '1y': '1 Year',
        '5y': '5 Years',
        all: 'All Dates',
      },
      keywordLabel: 'Topic or keyword search',
      keywordPlaceholder: 'e.g. logarithm, optics (comma-separated)',
      subjectLabel: 'Subject',
      allSubjects: 'All subjects',
      confidenceLabel: 'Confidence',
      allConfidence: 'All ratings',
      fromDateLabel: 'From date',
      toDateLabel: 'To date',
      clearFilters: 'Reset filters',
      summaryRecords: 'Matching records',
      summaryTotalTime: 'Filtered total',
      summaryAvgConfidence: 'Avg confidence',
      emptyNoData: 'No study records yet. Log your first session to search and analyze history.',
      emptyNoMatches: 'No sessions match your active filters. Try widening the date range or resetting filters.',
      logFirstBtn: 'Log a session',
      dateOrderError: 'From date must be earlier than or equal to To date.',
    },
    more: {
      title: 'Tools & Settings',
      subtitle: 'Focus timer, rule-based study coach, exam countdowns, reminders, and local backups.',
      sections: {
        timer: 'Timer',
        coach: 'Coach',
        exams: 'Exams',
        reminders: 'Reminders',
        stream: 'Stream',
        data: 'Data',
      },
      timer: {
        title: 'Focus Study Timer',
        subtitle: 'Timestamp-accurate stopwatch, break pause, and countdown that stay exact even in background tabs.',
        stopwatch: 'Stopwatch',
        pomodoro: 'Pomodoro (25m)',
        deepFocus: 'Deep Focus (45m)',
        custom: 'Custom',
        customMinsLabel: 'Minutes',
        customFormatPreview: (hrMin, mins) => `Equals ${hrMin} (${mins} mins)`,
        subjectTagLabel: 'Subject (optional)',
        subjectTagNone: 'Choose later in Log',
        start: 'Start',
        pauseBreak: 'Pause (Take a Break)',
        resume: 'Resume',
        reset: 'Reset',
        breakElapsedLabel: (clock) => `On break · ${clock}`,
        totalBreakNote: (hrMin) => `Total break time: ${hrMin}`,
        sendToLog: (mins) => `Finish & Log (${mins} min${mins === 1 ? '' : 's'})`,
        sendToLogDisabled: 'Start timer to record minutes',
        elapsedLabel: 'Elapsed time',
        remainingLabel: 'Time remaining',
        completedNote: 'Focus countdown complete. Send these minutes directly to your study log.',
        backgroundAccurateNote: 'Uses wall-clock timestamps saved locally — switching tabs never pauses accuracy.',
      },
      coach: {
        title: 'Smart Study Coach (Rule-Based)',
        subtitle: 'Deterministic insights calculated strictly from your browser storage — zero external APIs or fake claims.',
        emptyPrompt: 'Log at least one study session or load demo data to unlock personalized study coaching.',
        nextStepLabel: 'Recommended next study step',
        nextStepAction: (subject, topic, hrMin, mins) =>
          `Study ${subject}${topic ? ` (${topic})` : ''} for ${hrMin} (${mins} mins)`,
        nextStepReasonOverdue: (days) =>
          `It has been ${days} days since your last logged session — a quick refresh protects recall.`,
        nextStepReasonWeakest: (conf) =>
          `Currently your lowest-confidence subject at ${conf}/5. Focused practice gives the fastest gain.`,
        nextStepReasonTopic: (pct, remHrMin) =>
          `Already ${pct}% complete with ${remHrMin} left — finishing it closes an active Topic Aim.`,
        nextStepReasonExam: (examName, days) =>
          `${examName} is ${days === 0 ? 'today' : `in ${days} ${days === 1 ? 'day' : 'days'}`} — prioritize active recall now.`,
        nextStepReasonSteady: 'All active subjects look balanced — keep steady momentum today.',
        startTimerCta: 'Start focus timer',
        logStepCta: 'Log session',
        yesterdayNote: (hrsMin) => `Yesterday: ${hrsMin}.`,
        unstudiedListNote: (names, extraCount) =>
          `Not started yet: ${names}${extraCount > 0 ? ` (+${extraCount} more)` : ''}.`,
        todayVsAvgTitle: 'Today vs. previous days',
        todayHigher: (todayHrs, avgHrs, diffMins) =>
          `You studied ${todayHrs} hrs today — ${diffMins} mins above your previous 6-day daily average (${avgHrs} hrs/day).`,
        todayLower: (todayHrs, avgHrs, diffMins) =>
          `You studied ${todayHrs} hrs today — ${diffMins} mins below your previous 6-day average (${avgHrs} hrs/day). One short sprint closes the gap.`,
        todayEqual: (todayHrs) =>
          `Steady execution: ${todayHrs} hrs today matches your previous 6-day average.`,
        todayZero: (avgHrs) =>
          `No sessions logged yet today. Your recent pace is ${avgHrs} hrs/day — start with a focused 25-minute block.`,
        sevenDayAvgLabel: (hrMin) => `7-day avg: ${hrMin}/day`,
        activeDayAvgLabel: (hrMin, activeDays) => `Active-day avg: ${hrMin}/day (${activeDays}d)`,
        weakestTitle: 'Priority revision subject',
        weakestBody: (subject, conf, hrs, recMins) =>
          `${subject} has the lowest average confidence (${conf}/5 across ${hrs} hrs in the last 7 days). Schedule a ${recMins}-minute concept review and practice set.`,
        strongestTitle: 'Strongest momentum',
        strongestBody: (subject, conf, hrs) =>
          `${subject} leads your week at ${conf}/5 average confidence (${hrs} hrs logged). Keep maintenance reviews light.`,
        inactiveTitle: 'Inactive subject check',
        inactiveBody: (list, neverCount) =>
          `Not studied for 2+ days: ${list}.${neverCount > 0 ? ` ${neverCount} active subject${neverCount === 1 ? ' has' : 's have'} no logs yet.` : ''}`,
        inactiveClear: (neverCount) =>
          `Great rotation — none of your active subjects are overdue by 2+ days.${neverCount > 0 ? ` ${neverCount} active subject${neverCount === 1 ? ' has' : 's have'} not been started yet.` : ''}`,
        targetTitle: "Recommended target for today",
        targetBody: (hrs, mins, reason) => `Aim for ${hrs} hrs (${mins} mins) today. ${reason}`,
        reasonRemaining: (remHrs) =>
          `You still have ${remHrs} hrs remaining on this week's target, so splitting it evenly keeps your workload realistic.`,
        reasonExam: (examName, days) =>
          `${examName} is in ${days} ${days === 1 ? 'day' : 'days'} — adding focused revision protects recall.`,
        reasonSteady: 'Your weekly target is already on track; maintain consistency without burnout.',
        topicTitle: 'Topic aim spotlight',
        topicBody: (topic, subject, remMins, pct) =>
          `"${topic}" (${subject}) is ${pct}% complete with ${remMins} mins left to finish.`,
        summaryHoursLabel: 'Study Hours',
        summaryConfLabel: 'Avg Confidence',
        summaryWeakStrongLabel: 'Strong vs. Weak',
        summaryProgressLabel: 'Aims & Progress',
        summaryTodayWeekMeta: (todayHrMin, weekHrMin) => `Today: ${todayHrMin} · 7d: ${weekHrMin}`,
        summaryTotalSub: (sessions, days) => `${sessions} sessions across ${days} active day(s)`,
        summaryStrongWeakMeta: (strongText, weakText) => `Strong: ${strongText} · Weak: ${weakText}`,
        summaryProgressMeta: (completed, total) => `${completed}/${total} subject aims met`,
        qaTitle: 'Ask Study Coach (English or বাংলা)',
        qaSubtitle: 'Ask or speak direct questions about your study hours, confidence, weak subjects, or upcoming exams.',
        qaPlaceholder: 'Ask e.g. "Which subject is weakest?" or "কোন বিষয়টি দুর্বল?"',
        qaAskBtn: 'Ask Coach',
        qaSuggestedLabel: 'Quick questions:',
        qaClearBtn: 'Clear Q&A',
        qaYouLabel: 'You',
        qaCoachLabel: 'Study Coach',
        qaQuickStartTimer: 'Start Timer',
        qaQuickLog: 'Log Session',
        voiceMicAria: 'Ask Study Coach by voice',
        voiceListening: 'Listening... speak your study question now.',
        voiceUnsupported: 'Voice input is unavailable in this browser — type or pick a quick question above.',
        voiceError: 'Could not capture clear voice input — try speaking closer to the mic or type below.',
        unstudiedTag: '0 sessions (not logged)',
        shareTitle: 'Subject Time Share Breakdown',
        shareSubtitle: 'Actual time % & avg confidence per subject',
        trendTitle: 'Confidence Trend Analysis',
        trendDirImproving: 'Improving',
        trendDirDeclining: 'Declining',
        trendDirSteady: 'Steady',
        trendInsufficient: 'Log at least 2 study sessions to compare earlier vs. recent confidence trends.',
        trendOverallSummary: (earlier, recent, delta) =>
          `Overall confidence shifted from ${earlier}/5 (earlier half) to ${recent}/5 (recent half) (${delta}).`,
        recoveryTitle: 'Study Recovery Tracker',
        recoveryStreakRisk: 'Streak at risk today',
        recoveryShortfallSummary: (shortfallHrMin, sessionsPerDay, blockMins, days) =>
          `${shortfallHrMin} weekly shortfall — catch-up plan: ${sessionsPerDay} × ${blockMins}m/day across ${days} remaining day(s).`,
        recoveryOnTrack: 'Weekly study goal is on track — no recovery backlog right now.',
        recoveryNoWeeklyGoal: 'Set a Weekly Goal on Home to calculate weekly recovery pacing automatically.',
        recoveryTodayDeficit: (hrMin) => `Today's scheduled target gap: ${hrMin} remaining.`,
        recoveryReasonOverdue: (days) => `Not studied for ${days} days`,
        recoveryReasonLowConf: (conf) => `Low avg confidence (${conf}/5)`,
        recoveryReasonUnderAim: 'Behind active subject aim',
        recoveryTimerBtn: 'Timer',
      },
      exams: {
        title: 'Exam Countdown',
        subtitle: 'Keep upcoming test dates in view with live local day/hour counts.',
        nameLabel: 'Exam or subject name',
        namePlaceholder: 'e.g. Mathematics Mid-Term',
        dateLabel: 'Exam date',
        addBtn: 'Add Exam',
        todayBadge: 'Today',
        daysLeft: (days) => `${days} ${days === 1 ? 'day' : 'days'} left`,
        dhmLeft: (days, hours, mins) => `${days}d ${hours}h ${mins}m left`,
        dhmsLeft: (days, hours, mins, secs) =>
          `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s left`,
        daysAgo: (days) => `${days} ${days === 1 ? 'day' : 'days'} ago`,
        empty: 'No exams added yet. Add an upcoming exam date to track the countdown.',
        errorName: 'Enter an exam name.',
        errorDate: 'Select a valid exam date.',
      },
      reminders: {
        title: 'Persistent Study Reminders',
        subtitle: 'Checks full local date & 24h time automatically and keeps repeating until you log the subject or mark done.',
        subjectLabel: 'Subject',
        noteLabel: 'Topic or note (optional)',
        notePlaceholder: 'e.g. Solve 15 practice integrals',
        dateLabel: 'Date',
        timeLabel: 'Time',
        repeatLabel: 'Repeat alert',
        repeatOptions: {
          '15': 'Every 15 mins',
          '30': 'Every 30 mins',
          '60': 'Every 1 hour',
          '0': 'Once',
        },
        snoozedBadge: 'Snoozed 15m',
        addBtn: 'Set Reminder',
        statusDue: 'Due now',
        statusMissedDue: 'Overdue / Unlogged',
        statusUpNextToday: 'Up Next Today',
        statusUpcoming: 'Upcoming',
        statusDone: 'Done',
        dueMissedHeading: 'Overdue / Unlogged',
        upNextTodayHeading: 'Up Next Today',
        upcomingHeading: 'Upcoming',
        activeScheduledHeading: 'Active / Scheduled Reminders',
        completedHeading: 'Completed',
        quickPresetsLabel: 'Quick schedule:',
        presetToday: 'Today',
        presetTomorrow: 'Tomorrow',
        savedConfirm: (subject, dateLabel, time) =>
          `Saved reminder for ${subject} on ${dateLabel} at ${time}.`,
        logNowBtn: 'Log Now',
        markDone: 'Done',
        markUndone: 'Undo',
        empty: 'No reminders scheduled yet.',
        errorDateTime: 'Choose a valid date and time.',
        browserNotifTitle: 'Browser Notifications',
        browserNotifSub: 'Receive desktop/mobile alerts when scheduled reminders become due and repeat until logged.',
        browserNotifStatusGranted: 'Permission: Allowed',
        browserNotifStatusDenied: 'Permission: Blocked in browser',
        browserNotifStatusDefault: 'Permission: Not enabled yet',
        browserNotifStatusUnsupported: 'Not supported in this browser/preview',
        browserNotifEnableBtn: 'Enable Browser Reminders',
        browserNotifDisableBtn: 'Turn Off',
        browserNotifTestBtn: 'Test Browser Notification',
        browserNotifEnabledMsg: 'Active — overdue reminders notify cleanly and stop as soon as you log that subject.',
        browserNotifDeniedMsg: 'Notifications are blocked by browser/preview settings — in-app banners remain active.',
        browserNotifUnsupportedMsg: 'Browser Notification API is unavailable in this environment — in-app reminder banners will still alert you.',
        iframeNotice:
          'Preview notice: Inside an embedded preview iframe, browsers block OS-level notifications. In-app reminder banners alert you immediately here, and full browser notifications run in a regular browser tab (e.g. Vercel, Netlify, or GitHub Pages).',
      },
      prefs: {
        title: 'Target & Workload Guardrails',
        subtitle: 'Customize your soft daily target warning limit (non-blocking).',
        dailyCapLabel: 'Soft daily study limit (hours/day)',
        dailyCapHint: (weeklyHrs) => `Equivalent weekly threshold: ${weeklyHrs} hrs/week`,
        saveCapBtn: 'Save limit',
      },
      data: {
        title: 'Backup, Export & Preferences',
        subtitle: 'All study records live strictly inside your browser storage — zero login, zero server.',
        themeLabel: 'Appearance',
        languageLabel: 'Language',
        exportJson: 'Export JSON backup',
        importJson: 'Import JSON backup',
        exportCsv: 'Export CSV history',
        printSummary: 'Print summary',
        loadSample: 'Load realistic demo data',
        resetAll: 'Reset all data',
        confirmLoadSample: 'Replace current records with realistic multi-day PCMB demo data?',
        confirmResetAll: 'Delete all sessions, plans, aims, exams, and reminders? A single safety snapshot will be saved locally so you can undo right after.',
        localOnlyNote: 'Zero backend · Zero API keys · Saved automatically in localStorage.',
        dangerZoneTitle: 'Danger Zone',
        dangerZoneSubtitle: 'Destructive action. A single local safety snapshot is saved automatically before clearing your data.',
        resetAckLabel: 'I understand this will clear all current study records.',
        confirmResetBtn: 'Confirm reset',
        undoResetBtn: 'Undo Reset (Restore Last Data)',
        undoResetMeta: (sessionCount, savedTime) =>
          `Last reset snapshot · ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'} · Saved ${savedTime}`,
        undoBannerText: (sessionCount) =>
          `Study data cleared. Safety backup saved locally (${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}).`,
        dismissBanner: 'Dismiss restore notice',
      },
    },
    toasts: {
      sessionAdded: (subject, mins) => `Logged ${mins} mins for ${subject}.`,
      sessionUpdated: 'Study session updated.',
      sessionDeleted: 'Study session deleted.',
      streamUpdated: (streamName) => `Stream updated to ${streamName}.`,
      prefsSaved: 'Workload limit saved.',
      customSubjectAdded: (name) => `Added custom subject "${name}".`,
      customSubjectRemoved: (name) => `Removed custom subject "${name}".`,
      subjectAimSaved: 'Subject aim saved.',
      subjectAimUpdated: 'Subject aim updated.',
      subjectAimDeleted: 'Subject aim deleted.',
      topicAimSaved: 'Topic aim saved.',
      topicAimUpdated: 'Topic aim updated.',
      topicAimDeleted: 'Topic aim deleted.',
      timerSent: (mins) => `Sent ${mins} mins to Log Actual Study Hours. Pick confidence and save.`,
      timerSentRoundedMin: 'Sent 1 min (rounded up from under a minute) to Log Actual Study Hours.',
      timerDone: 'Focus countdown finished!',
      examAdded: 'Exam countdown added.',
      examDeleted: 'Exam removed.',
      reminderAdded: 'Reminder scheduled.',
      reminderUpdated: 'Reminder updated.',
      reminderSnoozed: 'Reminder snoozed for 15 minutes.',
      reminderDeleted: 'Reminder deleted.',
      jsonExported: 'JSON backup downloaded.',
      jsonImported: (count) => `Backup imported (${count} sessions loaded).`,
      jsonImportFailed: 'Invalid backup file. Existing data was not changed.',
      csvExported: 'CSV history downloaded.',
      sampleLoaded: 'Realistic multi-day PCMB demo data loaded.',
      dataReset: 'All study data cleared. A local safety backup was saved.',
      resetRestored: 'Previous study data restored.',
      testNotificationSent: 'Test notification sent!',
      testNotificationBlocked: 'Browser notifications are blocked or unsupported in this preview — in-app reminder banners remain active.',
      browserNotificationsOn: 'Browser notifications enabled.',
      browserNotificationsOff: 'Browser notifications turned off.',
      sessionRestored: (subject, mins) => `Restored ${subject} (${mins} mins) to your Study Log.`,
      weeklyGoalSaved: (hrs) => `Weekly goal updated to ${hrs} hrs.`,
      weeklyGoalCleared: 'Weekly goal cleared.',
    },
  },

  bn: {
    brand: 'StudySprint',
    units: {
      hr: 'ঘণ্টা',
      hrs: 'ঘণ্টা',
      min: 'মিনিট',
      mins: 'মিনিট',
      day: 'দিন',
      days: 'দিন',
      session: 'সেশন',
      sessions: 'সেশন',
      xp: 'XP',
      today: 'আজ',
      yesterday: 'গতকাল',
    },
    nav: {
      desktop: {
        dashboard: 'ড্যাশবোর্ড',
        aim: 'Aim',
        log: 'পড়ার সময় লগ',
        search: 'সার্চ ও অ্যানালাইসিস',
        more: 'আরও',
      },
      mobile: {
        dashboard: 'হোম',
        aim: 'Aim',
        log: 'লগ',
        search: 'সার্চ',
        more: 'আরও',
      },
      quickLogCta: 'পড়া লগ',
    },
    header: {
      streakLabel: 'স্ট্রিক',
      streakAtRisk: 'স্ট্রিক ঝুঁকিতে — আজ লগ করুন',
      xpLabel: 'পয়েন্ট',
      xpRuleToggleAria: 'XP ও স্ট্রিক যেভাবে কাজ করে',
      xpRuleHint: 'প্রতি সেশন/বিষয়ে +৫ XP · মিস হওয়া নির্ধারিত দিনে -৫ XP।',
      rankLabel: 'র‍্যাঙ্ক',
      nextRankHint: (remainingXp, nextRank) => `${nextRank} হতে আর ${remainingXp} XP`,
      maxRankHint: 'সর্বোচ্চ র‍্যাঙ্ক অর্জিত',
      lightMode: 'লাইট',
      darkMode: 'ডার্ক',
      switchThemeAria: 'রঙের থিম পরিবর্তন করুন',
    },
    ranks: {
      beginner: 'নবীন',
      learner: 'শিক্ষার্থী',
      scholar: 'স্কলার',
      sprinter: 'স্প্রিন্টার',
      master: 'মাস্টার',
    },
    streams: {
      title: 'স্টাডি স্ট্রিম ও বিষয়সমূহ',
      subtitle: 'আপনার নির্বাচিত বিভাগ অনুযায়ী ড্রপডাউন, চার্ট এবং স্মার্ট অ্যালার্ট সাজানো থাকে।',
      onboardingTitle: 'আপনার স্টাডি স্ট্রিম বেছে নিন',
      onboardingSub: 'আপনার বিভাগের বিষয়গুলো ফিল্টার করে চার্ট ও অ্যালার্ট পরিষ্কার রাখুন। পরে আরও ট্যাব থেকে বদলাতে পারবেন।',
      skipBtn: 'PCMB ডিফল্ট রাখুন',
      applyBtn: 'স্ট্রিম সেভ করুন',
      managerTitle: 'স্ট্রিম ও বিষয় ম্যানেজার',
      managerSub: 'পুরোনো লগ না হারিয়ে স্ট্রিম পরিবর্তন বা প্রতিটি বিষয় দেখানো/লুকানো নিয়ন্ত্রণ করুন।',
      toggleSubjectsLabel: 'সক্রিয় বিষয়সমূহ (চালু/বন্ধ করতে ক্লিক করুন)',
      customSubjectsLabel: 'কাস্টম বিষয়সমূহ',
      addCustomPlaceholder: 'যেমন Sanskrit, Statistics',
      addCustomBtn: 'বিষয় যোগ',
      removeCustomAria: (name) => `${name} বিষয়টি সরান`,
      errorCustomEmpty: 'বিষয়ের নাম লিখুন।',
      errorCustomDuplicate: 'এই বিষয়টি আগেই তালিকায় আছে।',
      activeCount: (count) => `${count} টি সক্রিয় বিষয়`,
      profiles: {
        pcmb: { name: 'বিজ্ঞান (PCMB)', desc: 'গণিত, পদার্থবিজ্ঞান, রসায়ন, জীববিজ্ঞান, ইংরেজি, বাংলা, CS' },
        pcm: { name: 'বিজ্ঞান (PCM)', desc: 'গণিত, পদার্থবিজ্ঞান, রসায়ন, ইংরেজি, বাংলা, CS' },
        commerce: { name: 'বাণিজ্য (Commerce)', desc: 'হিসাববিজ্ঞান, অর্থনীতি, গণিত, ইংরেজি, বাংলা, CS' },
        humanities: { name: 'মানবিক (Humanities)', desc: 'ইতিহাস, ভূগোল, অর্থনীতি, ইংরেজি, বাংলা' },
        custom: { name: 'কাস্টম / সব', desc: 'সব বিষয় দেখুন এবং নিজের মতো বেছে নিন' },
      },
    },
    sampleBanner: {
      text: 'বাস্তবসম্মত একাধিক দিনের PCMB ডেমো ডেটা লোড করা আছে (সাপ্তাহিক লক্ষ্য, অতীত/আসন্ন Aim ও ভারসাম্য অ্যালার্টসহ)।',
      resetAction: 'খালি শুরু করুন',
      dismiss: 'বন্ধ করুন',
    },
    reminderBanner: {
      duePrefix: 'বাকি রিমাইন্ডার:',
      overdueMessage: (subject, time) =>
        `বাকি রিমাইন্ডার: ${subject} (${time}) এখনো লগ করা হয়নি!`,
      snooze15: '১৫মি স্নুজ',
      markDone: 'সম্পন্ন',
      logNow: 'এখনই লগ',
      dismiss: 'বন্ধ',
    },
    common: {
      edit: 'এডিট',
      delete: 'ডিলিট',
      save: 'সেভ',
      update: 'আপডেট',
      cancel: 'বাতিল',
      confirm: 'নিশ্চিত',
      add: 'যোগ',
      clear: 'মুছুন',
      reset: 'রিসেট',
      close: 'বন্ধ',
      logAction: 'লগ',
      noneYet: 'এখনো নেই',
      noTopic: 'সাধারণ পড়া',
      topicPrefix: 'টপিক:',
      confidenceShort: (val) => `${val}/৫ আত্মবিশ্বাস`,
      confirmDeletePrompt: 'মুছবেন?',
    },
    dashboard: {
      title7d: 'এই সপ্তাহ (শেষ ৭ দিন)',
      title30d: 'শেষ ৩০ দিন',
      titleToday: 'আজ',
      titleYesterday: 'গতকাল',
      titlePickedDate: (dateLabel) => dateLabel,
      rollingNote: 'আজ পর্যন্ত রোলিং বাস্তব পড়া — সক্রিয় Aim ও সাপ্তাহিক লক্ষ্যের বিপরীতে।',
      singleDayNote: 'শুধুমাত্র এই নির্দিষ্ট দিনের Aim এবং বাস্তব লগের সরাসরি তুলনা।',
      rangeToday: 'আজ',
      rangeYesterday: 'গতকাল',
      rangePickDate: 'তারিখ বাছুন',
      range7d: 'শেষ ৭ দিন',
      range30d: 'শেষ ৩০ দিন',
      pickDateLabel: 'তারিখ নির্বাচন',
      prevDayAria: 'আগের দিন',
      nextDayAria: 'পরের দিন',
      view7d: '৭-দিন',
      view30d: '৩০-দিন',
      targetLabel: 'টার্গেট',
      actualLabel: 'বাস্তব পড়া',
      remainingLabel: 'বাকি আছে',
      exceededLabel: 'টার্গেটের চেয়ে বেশি',
      todayProgressLabel: 'আজকের অগ্রগতি',
      noTargetSet: 'কোনো টার্গেট নেই',
      setAimLink: 'Aim-এ সেট করুন',
      completeSuffix: 'সম্পন্ন',
      quickFocusTimer: 'ফোকাস টাইমার',
      quickAiCoach: 'কোচকে জিজ্ঞাসা',
      logStudyBtn: '+ পড়া লগ',
      quickStart: {
        title: 'StudySprint-এ স্বাগতম — আপনার প্রথম স্প্রিন্টের জন্য প্রস্তুত',
        subtitle: 'সরাসরি প্রথম স্টাডি সেশন লগ করে খালি অবস্থায় শুরু করুন, অথবা অ্যানালাইসিস দেখতে বাস্তবসম্মত ডেমো ডেটা লোড করুন।',
        logFirstBtn: '+ পড়া লগ',
        loadDemoBtn: 'ডেমো ডেটা লোড করুন',
      },
      weeklyGoal: {
        label: 'সাপ্তাহিক লক্ষ্য',
        createBtn: 'সাপ্তাহিক লক্ষ্য সেট',
        editBtn: 'লক্ষ্য বদলান',
        createTitle: 'সাপ্তাহিক পড়ার লক্ষ্য তৈরি করুন (ঘণ্টা)',
        editTitle: 'সাপ্তাহিক পড়ার লক্ষ্য সম্পাদনা (ঘণ্টা)',
        placeholder: 'যেমন 40',
        saveBtn: 'লক্ষ্য সেভ',
        errorInvalid: '০.৫ থেকে ১৬৮ ঘণ্টার মধ্যে সঠিক সাপ্তাহিক লক্ষ্য দিন।',
        preview: (mins, avgDailyHrs) => `${mins} মিনিট · ~${avgDailyHrs} ঘণ্টা/দিন`,
        softCapHint: (dailyHrs, capHrs) =>
          `লক্ষ্য রাখুন: ~${dailyHrs} ঘণ্টা/দিন আপনার ${capHrs} ঘণ্টার দৈনিক সীমা ছাড়িয়ে যাচ্ছে।`,
      },
      kpi: {
        totalStudied7d: 'মোট পড়া (শেষ ৭ দিন)',
        totalStudied30d: 'মোট পড়া (শেষ ৩০ দিন)',
        totalStudiedDay: (dateLabel) => `মোট পড়া (${dateLabel})`,
        weakestSubject: 'সবচেয়ে দুর্বল বিষয়',
        weakestHint: 'সর্বনিম্ন গড় আত্মবিশ্বাস (সমানে কম মিনিট)',
        strongestSubject: 'সবচেয়ে শক্তিশালী বিষয়',
        strongestToday: 'আজ',
        strongestWindow7d: '৭ দিন',
        strongestWindow30d: '৩০ দিন',
        remainingTarget: 'বাকি টার্গেট',
        paceNeeded: (hrsPerDay) => `দিনে ${hrsPerDay} ঘণ্টা প্রয়োজন`,
        paceDaysLeft: (hrsPerDay, days) => `দিনে ${hrsPerDay} ঘণ্টা (${days} দিন বাকি)`,
        dueTodayPace: (hrs) => `আজই বাকি: ${hrs} ঘণ্টা`,
        targetReached: 'টার্গেট পূরণ হয়েছে',
        avgConfidence: 'গড় আত্মবিশ্বাস',
        streakXpSub: (days, xp) => `${days} দিন স্ট্রিক · ${xp} XP`,
      },
      charts: {
        aimVsActualTitle: 'Aim বনাম বাস্তব পড়া',
        aimVsActualSub: 'নির্বাচিত সময়ে একক সক্রিয় Aim এবং বাস্তব পড়ার তুলনা।',
        compareAimTab: 'Aim বনাম বাস্তব',
        actualStudyTab: 'বাস্তব পড়া',
        barMode: 'বার',
        doughnutMode: 'বৃত্ত',
        progressRingsMode: 'রিং',
        aimSeries: 'Aim',
        actualSeries: 'বাস্তব পড়া',
        dailyTitle7d: 'দৈনিক পড়াশোনা (শেষ ৭ দিন)',
        dailyTitle30d: 'দৈনিক পড়াশোনা (শেষ ৩০ দিন)',
        dailySub: 'আজসহ প্রতিটি ক্যালেন্ডার দিনে লগ করা মোট ঘণ্টা।',
        confidenceTitle: 'বিষয়ভিত্তিক গড় আত্মবিশ্বাস',
        confidenceSub: 'বিস্তারিত দেখতে যেকোনো বারে ট্যাপ করুন — মোবাইলেও কোনো লেখা ঢেকে যাবে না।',
        confidenceSeries: 'গড় আত্মবিশ্বাস',
        confidenceListTitle: 'বিষয়ভিত্তিক আত্মবিশ্বাস স্কোর (১–৫)',
        hoursAxis: 'ঘণ্টা',
        emptyChart: 'চার্ট দেখতে একটি সেশন লগ করুন বা ডেমো ডেটা লোড করুন।',
        loadSampleCta: 'ডেমো ডেটা লোড',
        logFirstCta: '+ পড়া লগ',
        sessionCountTip: (count) => `${count} টি সেশন`,
        selectedDetailsTitle: 'নির্বাচিত বিষয়ের বিস্তারিত',
        selectedDayTitle: 'নির্বাচিত দিনের বিস্তারিত',
        tapBarHint: 'পূর্ণ তথ্য ও তুলনা দেখতে নিচে যেকোনো বারে ট্যাপ করুন।',
        closeDetails: 'বিস্তারিত বন্ধ',
        noAimSetShort: 'Aim নেই',
        noAimShowingActual: 'কোনো Aim নির্ধারিত নেই — আসল পড়ার ঘণ্টা দেখানো হচ্ছে',
        aimCompletionPct: (pct) => `Aim-এর ${pct}%`,
        aimSummary: (actualHrMin, aimHrMin) => `${actualHrMin} / ${aimHrMin}`,
        surplusNote: (hrMin) => `+${hrMin} এগিয়ে`,
        remainingNote: (hrMin) => `${hrMin} বাকি`,
        subjectTimeTitle: 'বিষয়ভিত্তিক পড়ার সময়',
        subjectTimeSub: 'নির্বাচিত সময়ে প্রতিটি বিষয়ের মোট ঘণ্টা ও শেয়ার। বিস্তারিত দেখতে বারে ট্যাপ করুন।',
        sharePctLabel: (pct) => `${pct}% অংশ`,
        breakdownTitle: 'বিষয়ভিত্তিক বিভাজন',
        colSubject: 'বিষয়',
        colAim: 'Aim',
        colActual: 'বাস্তব',
        colDiff: 'পার্থক্য',
        colProgress: 'Aim বনাম বাস্তব',
        colRemaining: 'বাকি',
        colConf: 'আত্মবিশ্বাস',
        targetMetShort: 'পূর্ণ',
        hoursLeftShort: (hrs) => `${hrs}ঘ বাকি`,
        hoursAheadShort: (hrs) => `+${hrs}ঘ এগিয়ে`,
      },
      examCountdown: {
        title: 'পরীক্ষার কাউন্টডাউন',
        subtitle: 'প্রতি সেকেন্ডে লাইভ আপডেট ও আসন্ন পরীক্ষার জরুরি রিভিশন সতর্কতা।',
        todayUrgent: 'আজ · পরীক্ষার দিন · শেষ রিভিশন',
        urgentBadge: 'জরুরি (<= ৭ দিন) · এখনই রিভিশন',
        soonBadge: 'কাছাকাছি (<= ৩০ দিন) · রিভিশন প্ল্যান করুন',
        daysLeft: (days) => `${days} দিন বাকি`,
        dhmLeft: (days, hours, mins) => `${days}দিন ${hours}ঘণ্টা ${mins}মি বাকি`,
        dhmsLeft: (days, hours, mins, secs) =>
          `${days}দিন ${String(hours).padStart(2, '0')}ঘ ${String(mins).padStart(2, '0')}মি ${String(secs).padStart(2, '0')}সে বাকি`,
        manageBtn: 'পরীক্ষা পরিচালনা',
        addExamBtn: 'পরীক্ষার তারিখ যোগ',
        emptyHint: 'এখনো কোনো আসন্ন পরীক্ষা সেট করা নেই — পরীক্ষার তারিখ যোগ করুন।',
      },
      alerts: {
        title: 'স্মার্ট অ্যালার্ট ও অ্যাকশনেবল কোচ',
        subtitle: 'সর্বোচ্চ ৪টি অগ্রাধিকার সতর্কতা — রিমাইন্ডার, রিভিশন গ্যাপ, সাপ্তাহিক গতি ও দুর্বল বিষয়।',
        summaryGoingWell: 'ভালো চলছে',
        summaryWeakest: 'সবচেয়ে দুর্বল বিষয়',
        summaryInactive: '২+ দিন পড়া হয়নি',
        summaryNone: 'এই মুহূর্তে নেই',
        shortfallWeek: (hrs, mins) =>
          `এই সপ্তাহের টার্গেট পূরণে এখনো ${hrs} ঘণ্টা বাকি (${mins} মিনিট)।`,
        shortfallMonth: (hrs, mins) =>
          `৩০ দিনের টার্গেট পূরণে এখনো ${hrs} ঘণ্টা বাকি (${mins} মিনিট)।`,
        shortfallDay: (hrs, mins) =>
          `এই দিনের টার্গেট পূরণে এখনো ${hrs} ঘণ্টা বাকি (${mins} মিনিট)।`,
        noTargetAlert: 'এখনো কোনো টার্গেট সেট করা হয়নি। উপরে সাপ্তাহিক লক্ষ্য বা Aim ট্যাবে বিষয় Aim দিন।',
        praiseWeek: (actualHrs, targetHrs) =>
          `দারুণ ধারাবাহিকতা — এই সপ্তাহে ${actualHrs} ঘণ্টা পড়ে আপনি ${targetHrs} ঘণ্টার টার্গেট ছুঁয়েছেন।`,
        praiseMonth: (actualHrs, targetHrs) =>
          `অসাধারণ — ৩০ দিনে ${actualHrs} ঘণ্টা পড়ে আপনি ${targetHrs} ঘণ্টার লক্ষ্য পূরণ করেছেন।`,
        praiseDay: (actualHrs, targetHrs) =>
          `দিনের লক্ষ্য পূর্ণ — ${targetHrs} ঘণ্টার লক্ষ্যে ${actualHrs} ঘণ্টা পড়া সম্পন্ন।`,
        dueReminderAlert: (subject, time) =>
          `বাকি রিমাইন্ডার (${time}): আজ ${subject}-এ কোনো সেশন লগ হয়নি — ফোকাস শুরু করুন বা সম্পন্ন করুন।`,
        goalReachedPrompt: (actualHrs, targetHrs) =>
          `সাপ্তাহিক লক্ষ্য পূরণ (${actualHrs} / ${targetHrs} ঘণ্টা)! গতি ধরে রাখুন বা পরের সপ্তাহের লক্ষ্য বাড়ান।`,
        weakestFocusMsg: (subject, conf, hrMin) =>
          `${subject} বর্তমানে সবচেয়ে দুর্বল (${conf}/৫ আত্মবিশ্বাস, ${hrMin}) — ফোকাস টাইমার চালু করুন বা অনুশীলন সেশন লগ করুন।`,
        tagReminder: 'বাকি রিমাইন্ডার',
        tagGoal: 'টার্গেট বাকি',
        tagOnTrack: 'লক্ষ্য পূর্ণ',
        tagOverdue: 'রিভিশন',
        tagUnstudied: 'অধ্যয়ন বাকি',
        tagCoach: 'কোচ পরামর্শ',
        tagWeakest: 'দুর্বল বিষয়',
        actionLogBtn: '+ লগ',
        actionTimerBtn: 'ফোকাস টাইমার',
        actionEditGoalBtn: 'লক্ষ্য বদলান',
        overdueAlertMsg: (subject, days, lastDate, conf) =>
          days === null || !lastDate
            ? `${subject}-এ এখনো কোনো সেশন লগ হয়নি — প্রথম সেশন শুরু করুন।`
            : days === 2
              ? `${subject} শীঘ্রই রিভিশন করুন — ২ দিনের বিরতি (${lastDate}${conf ? `, ${conf}/৫` : ''})।`
              : `${subject} আগে রিভিশন করুন — ${days} দিনের বিরতি (${lastDate}${conf ? `, ${conf}/৫` : ''})।`,
        dateUnstudiedAlertMsg: (subject, dateLabel) =>
          `${dateLabel}-এ ${subject} পড়া হয়নি — পরের দিন অতিরিক্ত সময় দিন।`,
        recencyTitle: 'বিষয়ভিত্তিক সর্বশেষ পড়া (Recency)',
        recencyToday: 'আজ',
        recencyYesterday: '১ দিন আগে',
        recencyDaysAgo: (days) => `${days} দিন আগে`,
        recencyDue: '২ দিন গ্যাপ · পরিকল্পনা',
        recencyUrgent: '৩+ দিন গ্যাপ · আগে রিভিশন',
        recencyNever: '০ঘ · প্রথম লগ',
        neverShort: '০ঘ',
        noActiveAlerts: 'সবকিছু সুন্দর ভারসাম্যে আছে — লাইভ পরামর্শ পেতে সেশন বা Aim যোগ করুন।',
      },
    },
    aim: {
      title: 'বিষয় ও টপিক Aim',
      subtitle: 'সাপ্তাহিক, বিষয়ভিত্তিক ও টপিক লক্ষ্য ঠিক করুন এবং বাস্তব পড়ার সাথে তুলনা করুন।',
      weeklyGoalTitle: '৭-দিনের সাপ্তাহিক পড়ার লক্ষ্য',
      weeklyGoalSub: 'আপনার হোম ড্যাশবোর্ডের বাকি টার্গেট ও রিকভারি গতির সাথে সরাসরি সিঙ্ক থাকে।',
      weeklyGoalUnset: 'এখনো কোনো সাপ্তাহিক লক্ষ্য নেই — নিচের দ্রুত বাটন বা কাস্টম ঘণ্টা দিয়ে সেট করুন।',
      streamToggleTitle: 'আমার সক্রিয় বিষয় ও স্ট্রিম',
      streamShowBtn: 'বিষয় সাজান',
      streamHideBtn: 'লুকান',
      directSubjectsSub: 'যেকোনো বিষয়ে ক্লিক করে সরাসরি চালু/বন্ধ করুন, স্ট্রিম প্রিসেট বেছে নিন বা কাস্টম বিষয় যোগ করুন।',
      scopeAll: 'সব সময়',
      scope7d: 'শেষ ৭ দিন',
      scope30d: 'শেষ ৩০ দিন',
      scopeNoteAll: 'সাধারণ Aim সব তারিখের লগের সাথে এবং তারিখযুক্ত Aim নির্ধারিত সময়ের সাথে মিলবে।',
      scopeNote7d: 'সাধারণ Aim শেষ ৭ দিনের সাথে এবং তারিখযুক্ত Aim নির্ধারিত সময়ের সাথে মিলবে।',
      scopeNote30d: 'সাধারণ Aim শেষ ৩০ দিনের সাথে এবং তারিখযুক্ত Aim নির্ধারিত সময়ের সাথে মিলবে।',
      subjectSectionTitle: 'বিষয়ভিত্তিক Aim',
      subjectSectionSub: 'আজ, আসন্ন, অতীত ও সাধারণ — ৪টি পরিচ্ছন্ন বিভাগে সাজানো।',
      topicSectionTitle: 'টপিকভিত্তিক Aim',
      topicSectionSub: 'নির্দিষ্ট টপিকের লক্ষ্য মিনিট বা ঘণ্টায়।',
      unifiedFormTitle: 'Aim যোগ করুন',
      unifiedFormEditTitle: 'Aim এডিট করুন',
      unifiedFormSub: 'বিষয় বেছে নিন, চাইলে টপিক যোগ করুন (বা সামগ্রিক বিষয় Aim-এর জন্য খালি রাখুন), ঘণ্টা ও মিনিট লিখুন এবং ঐচ্ছিক তারিখ দিন।',
      addUnifiedAimBtn: 'Aim যোগ করুন',
      updateUnifiedAimBtn: 'Aim আপডেট করুন',
      quickPickSubjectLabel: 'সক্রিয় বিষয়:',
      selectSubject: 'বিষয় নির্বাচন করুন',
      targetHoursLabel: 'লক্ষ্য ঘণ্টা',
      targetHoursPlaceholder: 'যেমন ৬',
      hoursFieldLabel: 'ঘণ্টা',
      minutesFieldLabel: 'মিনিট',
      hoursPlaceholder: '0',
      minutesPlaceholder: '45',
      liveTotalPreview: (hrMin, decHrs, totalMins) =>
        `মোট: ${hrMin} (${decHrs} ঘণ্টা · ${totalMins} মিনিট)`,
      optionalDatesLabel: 'ঐচ্ছিক তারিখ বা তারিখ পরিসর',
      fromDateLabel: 'শুরুর তারিখ',
      toDateLabel: 'শেষের তারিখ',
      singleDateHint: 'সাধারণ লক্ষ্যের জন্য খালি রাখুন, বা ১ দিনের জন্য শুধু শুরুর তারিখ দিন।',
      generalScopeTag: 'সাধারণ লক্ষ্য',
      clearDatesBtn: 'তারিখ মুছুন',
      topicNameLabel: 'টপিক',
      topicNamePlaceholder: 'যেমন Logarithm',
      topicOptionalPlaceholder: 'যেমন Logarithm (খালি রাখলে সামগ্রিক বিষয় Aim)',
      topicOptionalHint: 'ঐচ্ছিক — খালি রাখলে সামগ্রিক বিষয় Aim তৈরি হয়; টপিক লিখলে হুবহু টপিক-ভিত্তিক অগ্রগতি ট্র্যাক হয়।',
      addSubjectAimBtn: 'বিষয় Aim যোগ করুন',
      updateSubjectAimBtn: 'বিষয় Aim আপডেট',
      addTopicAimBtn: 'টপিক Aim যোগ করুন',
      updateTopicAimBtn: 'টপিক Aim আপডেট',
      aimListTitle: 'আপনার স্টাডি Aimসমূহ',
      filterAllAims: 'সব',
      filterSubjectAims: 'বিষয়',
      filterTopicAims: 'টপিক',
      subjectAimBadge: 'বিষয় Aim',
      topicAimBadge: 'টপিক Aim',
      aimLabel: 'লক্ষ্য',
      actualLabel: 'বাস্তব',
      remainingLabel: 'বাকি',
      surplusLabel: 'অতিরিক্ত পড়া',
      statusNotStarted: 'শুরু হয়নি',
      statusInProgress: 'চলমান',
      statusCompleted: 'সম্পন্ন',
      emptySubjectAims: 'এখনো কোনো বিষয়ভিত্তিক Aim নেই। উপরে ঘণ্টা ও মিনিট দিয়ে লক্ষ্য যোগ করুন।',
      emptyTopicAims: 'এখনো কোনো টপিকভিত্তিক Aim নেই। উদাহরণ: গণিত — Logarithm ২ ঘণ্টা ০ মিনিট।',
      emptyAllAims: 'এখনো কোনো Aim নেই। উপরে Aim যোগ করুন ফর্ম ব্যবহার করে বিষয় বা টপিক লক্ষ্য ঠিক করুন।',
      exactMatchNote: 'টপিক মিল নির্ভুলভাবে (হুবহু ও কেস-ইনসেন্সিটিভ) হয়, তাই "Log" কখনো "Logarithm"-এর সাথে মেশে না।',
      groupToday: 'আজকের Aim',
      groupUpcoming: 'আসন্ন ও তারিখ-পরিসরের Aim',
      groupPast: 'অতীতের Aim',
      groupGeneral: 'সাধারণ Aim (তারিখহীন)',
      pastExceeded: 'লক্ষ্যের বেশি',
      pastCompleted: 'সম্পন্ন',
      pastMissed: 'বাকি রয়ে গেছে',
      setReminderBtn: 'রিমাইন্ডার',
      topicSuggestionsLabel: 'লগ করা টপিক:',
      paceWarningTitle: 'দৈনিক উচ্চ লক্ষ্য সতর্কতা',
      paceWarningBody: (dailyHrs, capHrs) =>
        `এটি দিনে গড়ে ~${dailyHrs} ঘণ্টা, যা আপনার সুস্থ পড়ার সীমা (${capHrs} ঘণ্টা/দিন) ছাড়িয়ে যাচ্ছে। চাইলে কমিয়ে নিন বা নিশ্চিত করে সেভ করুন।`,
      paceConfirmSaveBtn: 'নিশ্চিত ও সেভ',
      paceAdjustBtn: 'সময় বদলান',
      errors: {
        subjectRequired: 'অনুগ্রহ করে একটি বিষয় নির্বাচন করুন।',
        targetPositive: 'মোট লক্ষ্য ০ মিনিটের চেয়ে বেশি হতে হবে।',
        targetWholeNonNeg: 'ঘণ্টা ও মিনিটে ০ বা ধনাত্মক পূর্ণসংখ্যা লিখুন।',
        dateOrderInvalid: 'শেষের তারিখ শুরুর তারিখের সমান বা পরের হতে হবে।',
        subjectAimDuplicate: 'এই বিষয় ও তারিখের জন্য Aim আগেই আছে। নিচ থেকে এডিট করুন।',
        topicRequired: 'অনুগ্রহ করে টপিকের নাম লিখুন।',
        topicAimDuplicate: 'এই বিষয়, টপিক ও তারিখের Aim আগেই রয়েছে। নিচ থেকে এডিট করুন।',
      },
    },
    log: {
      heading: 'বাস্তব পড়ার সময় লগ করুন',
      subheading: 'সম্পন্ন পড়াশোনা নথিভুক্ত করুন। মিনিট এবং আত্মবিশ্বাস শুরুতে খালি থাকে।',
      editingBanner: (subject, date) => `সেশন এডিট করা হচ্ছে: ${subject} · ${date}`,
      cancelEdit: 'এডিট বাতিল',
      dateLabel: 'তারিখ',
      subjectLabel: 'বিষয়',
      subjectPlaceholder: 'বিষয় নির্বাচন করুন',
      topicLabel: 'পঠিত টপিক',
      optionalTag: 'ঐচ্ছিক',
      topicPlaceholder: 'যেমন Logarithm, আলোকবিজ্ঞান',
      durationLabel: 'পড়ার সময়',
      hoursLabel: 'ঘণ্টা',
      minutesFieldLabel: 'মিনিট',
      hoursPlaceholder: '0',
      minutesPlaceholder: '45',
      liveConversion: (hrMin, totalMins, decHrs) => `${hrMin} = ${totalMins} মিনিট (${decHrs} ঘণ্টা)`,
      quickMinutesLabel: 'দ্রুত বাছাই',
      confidenceLabel: 'আত্মবিশ্বাস (১ থেকে ৫)',
      confidenceLevels: {
        1: 'খুব কম',
        2: 'কম',
        3: 'মাঝারি',
        4: 'ভালো',
        5: 'সম্পূর্ণ আয়ত্তে',
      },
      submitBtn: 'সেশন সেভ করুন',
      updateBtn: 'সেশন আপডেট করুন',
      savedHeading: 'সংরক্ষিত স্টাডি সেশনসমূহ',
      savedCount: (count) => `${count} টি রেকর্ড · তারিখ অনুযায়ী সাজানো`,
      dateGroupCount: (hrs, count) => `${hrs} ঘণ্টা · ${count} টি সেশন`,
      todayEmptyGroup: 'আজ এখনো কোনো সেশন লগ হয়নি',
      emptyList: 'এখনো কোনো সেশন সেভ করা হয়নি। উপরের ফর্ম থেকে প্রথম সেশন লগ করুন।',
      duplicateAllowCheck: 'তবুও সেভ করুন (ইচ্ছাকৃত ডুপ্লিকেট নিশ্চিত করুন)',
      undoDeleteBanner: (subject, mins) => `${subject} (${mins} মিনিট) মুছে ফেলা হয়েছে`,
      undoDeleteCountdown: (seconds) => `ফিরিয়ে আনার সময় বাকি: ${seconds} সেকেন্ড`,
      undoDeleteBtn: 'ফিরিয়ে আনুন',
      errors: {
        dateRequired: 'অনুগ্রহ করে পড়ার তারিখ দিন।',
        dateInvalid: 'সঠিক তারিখ নির্বাচন করুন।',
        dateFuture: 'বাস্তব পড়ার লগে ভবিষ্যতের তারিখ দেওয়া যাবে না।',
        subjectRequired: 'অনুগ্রহ করে একটি বিষয় নির্বাচন করুন।',
        minutesRequired: 'অনুগ্রহ করে পড়ার ঘণ্টা বা মিনিট লিখুন।',
        minutesInteger: 'ঘণ্টা ও মিনিটে ০ বা ধনাত্মক পূর্ণসংখ্যা লিখুন।',
        minutesRange: 'মোট পড়ার সময় ১ মিনিট থেকে ২৪ ঘণ্টার (১৪৪০ মিনিট) মধ্যে হতে হবে।',
        confidenceRequired: 'অনুগ্রহ করে ১ থেকে ৫ এর মধ্যে আত্মবিশ্বাস নির্বাচন করুন।',
        duplicateEntry:
          'একই তারিখ, বিষয়, টপিক, মিনিট ও আত্মবিশ্বাসসহ একটি সেশন আগেই সেভ করা আছে। আলাদা সেশন হলে নিচের বক্সে টিক দিন।',
      },
    },
    search: {
      title: 'ডেটা, সার্চ ও অ্যানালাইসিস',
      subtitle: 'সময়কাল, বিষয়, আত্মবিশ্বাস এবং টপিক দিয়ে সম্পূর্ণ ইতিহাস খুঁজুন।',
      presets: {
        '7d': '৭ দিন',
        '30d': '৩০ দিন',
        '1y': '১ বছর',
        '5y': '৫ বছর',
        all: 'সব তারিখ',
      },
      keywordLabel: 'টপিক বা কীওয়ার্ড সার্চ',
      keywordPlaceholder: 'যেমন logarithm, আলোক (কমা দিয়ে আলাদা করুন)',
      subjectLabel: 'বিষয়',
      allSubjects: 'সব বিষয়',
      confidenceLabel: 'আত্মবিশ্বাস',
      allConfidence: 'সব রেটিং',
      fromDateLabel: 'শুরুর তারিখ',
      toDateLabel: 'শেষের তারিখ',
      clearFilters: 'ফিল্টার রিসেট',
      summaryRecords: 'মিলে যাওয়া রেকর্ড',
      summaryTotalTime: 'মোট ফিল্টারকৃত সময়',
      summaryAvgConfidence: 'গড় আত্মবিশ্বাস',
      emptyNoData: 'এখনো কোনো রেকর্ড নেই। অ্যানালাইসিস দেখতে প্রথম সেশন লগ করুন।',
      emptyNoMatches: 'বর্তমান ফিল্টারে কোনো সেশন পাওয়া যায়নি। তারিখ বাড়ান বা ফিল্টার রিসেট করুন।',
      logFirstBtn: 'সেশন লগ করুন',
      dateOrderError: 'শুরুর তারিখ শেষের তারিখের আগে বা সমান হতে হবে।',
    },
    more: {
      title: 'টুলস ও সেটিংস',
      subtitle: 'ফোকাস টাইমার, নিয়ম-ভিত্তিক স্টাডি কোচ, পরীক্ষার কাউন্টডাউন, রিমাইন্ডার এবং ব্যাকআপ।',
      sections: {
        timer: 'টাইমার',
        coach: 'কোচ',
        exams: 'পরীক্ষা',
        reminders: 'রিমাইন্ডার',
        stream: 'স্ট্রিম',
        data: 'ব্যাকআপ',
      },
      timer: {
        title: 'ফোকাস স্টাডি টাইমার',
        subtitle: 'টাইমস্ট্যাম্প-ভিত্তিক স্টপওয়াচ, ব্রেক বিরতি ও কাউন্টডাউন — ট্যাব ব্যাকগ্রাউন্ডে থাকলেও সময় নিখুঁত থাকে।',
        stopwatch: 'স্টপওয়াচ',
        pomodoro: 'পোমোডোরো (২৫মি)',
        deepFocus: 'ডিপ ফোকাস (৪৫মি)',
        custom: 'কাস্টম',
        customMinsLabel: 'মিনিট',
        customFormatPreview: (hrMin, mins) => `সমান ${hrMin} (${mins} মিনিট)`,
        subjectTagLabel: 'বিষয় (ঐচ্ছিক)',
        subjectTagNone: 'লগে গিয়ে বাছাই করব',
        start: 'শুরু',
        pauseBreak: 'বিরতি (ব্রেক নিন)',
        resume: 'চালু',
        reset: 'রিসেট',
        breakElapsedLabel: (clock) => `বিরতিতে · ${clock}`,
        totalBreakNote: (hrMin) => `মোট বিরতির সময়: ${hrMin}`,
        sendToLog: (mins) => `শেষ করে লগ করুন (${mins} মিনিট)`,
        sendToLogDisabled: 'মিনিট রেকর্ড করতে টাইমার চালু করুন',
        elapsedLabel: 'অতিবাহিত সময়',
        remainingLabel: 'বাকি সময়',
        completedNote: 'ফোকাস সেশন সম্পন্ন হয়েছে! এক ক্লিকে মিনিটগুলো লগে পাঠান।',
        backgroundAccurateNote: 'ব্রাউজারের আসল ঘড়ির টাইমস্ট্যাম্প ব্যবহার করে — ট্যাব বদলালেও সময় হারায় না।',
      },
      coach: {
        title: 'স্মার্ট স্টাডি কোচ (নিয়ম-ভিত্তিক)',
        subtitle: 'কোনো বহিরাগত API ছাড়াই আপনার ব্রাউজার ডেটা থেকে নির্ধারিত নিয়মে হিসাব করা পরামর্শ।',
        emptyPrompt: 'ব্যক্তিগত পরামর্শ পেতে কমপক্ষে একটি সেশন লগ করুন বা ডেমো ডেটা লোড করুন।',
        nextStepLabel: 'পরবর্তী করণীয় সেশন',
        nextStepAction: (subject, topic, hrMin, mins) =>
          `${subject}${topic ? ` (${topic})` : ''} পড়ুন — ${hrMin} (${mins} মিনিট)`,
        nextStepReasonOverdue: (days) =>
          `${days} দিন ধরে এই বিষয়টি পড়া হয়নি — ছোট রিভিশন স্মৃতি সতেজ রাখবে।`,
        nextStepReasonWeakest: (conf) =>
          `বর্তমানে সবচেয়ে কম আত্মবিশ্বাস (${conf}/৫) এই বিষয়ে। এখন অনুশীলন করলে দ্রুত উন্নতি হবে।`,
        nextStepReasonTopic: (pct, remHrMin) =>
          `ইতিমধ্যে ${pct}% সম্পন্ন এবং মাত্র ${remHrMin} বাকি — শেষ করলে টপিক Aim পূর্ণ হবে।`,
        nextStepReasonExam: (examName, days) =>
          `${examName} পরীক্ষা ${days === 0 ? 'আজ' : `আর ${days} দিন পর`} — অ্যাক্টিভ রিভিশনে অগ্রাধিকার দিন।`,
        nextStepReasonSteady: 'সব সক্রিয় বিষয়ের গতি ভারসাম্যপূর্ণ — ধারাবাহিকতা বজায় রাখুন।',
        startTimerCta: 'ফোকাস টাইমার চালু',
        logStepCta: 'সেশন লগ করুন',
        yesterdayNote: (hrsMin) => `গতকাল পড়েছেন: ${hrsMin}।`,
        unstudiedListNote: (names, extraCount) =>
          `এখনো শুরু হয়নি: ${names}${extraCount > 0 ? ` (+আরও ${extraCount}টি)` : ''}।`,
        todayVsAvgTitle: 'আজ বনাম আগের দিনগুলো',
        todayHigher: (todayHrs, avgHrs, diffMins) =>
          `আজ আপনি ${todayHrs} ঘণ্টা পড়েছেন — যা আগের ৬ দিনের দৈনিক গড় (${avgHrs} ঘণ্টা/দিন) থেকে ${diffMins} মিনিট বেশি।`,
        todayLower: (todayHrs, avgHrs, diffMins) =>
          `আজ আপনি ${todayHrs} ঘণ্টা পড়েছেন — আগের ৬ দিনের গড় (${avgHrs} ঘণ্টা/দিন) থেকে ${diffMins} মিনিট কম। ছোট আরেকটি সেশন ব্যবধান ঘুচিয়ে দেবে।`,
        todayEqual: (todayHrs) =>
          `দারুণ ধারাবাহিকতা: আজকের ${todayHrs} ঘণ্টা আপনার আগের ৬ দিনের গড়ের সমান।`,
        todayZero: (avgHrs) =>
          `আজ এখনো কোনো সেশন লগ হয়নি। আপনার সাম্প্রতিক গড় ${avgHrs} ঘণ্টা/দিন — ২৫ মিনিটের ফোকাস দিয়ে শুরু করুন।`,
        sevenDayAvgLabel: (hrMin) => `৭-দিনের গড়: ${hrMin}/দিন`,
        activeDayAvgLabel: (hrMin, activeDays) => `সক্রিয় দিনের গড়: ${hrMin}/দিন (${activeDays} দিন)`,
        weakestTitle: 'অগ্রাধিকার রিভিশন বিষয়',
        weakestBody: (subject, conf, hrs, recMins) =>
          `শেষ ৭ দিনে ${subject}-এ গড় আত্মবিশ্বাস সবচেয়ে কম (${conf}/৫, মোট ${hrs} ঘণ্টা)। ${recMins} মিনিটের রিভিশন ও অনুশীলন করুন।`,
        strongestTitle: 'সবচেয়ে ভালো অগ্রগতি',
        strongestBody: (subject, conf, hrs) =>
          `এই সপ্তাহে ${subject} শীর্ষে আছে (${conf}/৫ গড় আত্মবিশ্বাস, ${hrs} ঘণ্টা)। নিয়মিত হালকা রিভিশন বজায় রাখুন।`,
        inactiveTitle: 'দীর্ঘদিন না পড়া বিষয়',
        inactiveBody: (list, neverCount) =>
          `২+ দিন ধরে পড়া হয়নি: ${list}।${neverCount > 0 ? ` এছাড়া ${neverCount} টি সক্রিয় বিষয় এখনো শুরু হয়নি।` : ''}`,
        inactiveClear: (neverCount) =>
          `চমৎকার ব্যালেন্স — আপনার কোনো সক্রিয় বিষয়ই ২+ দিন বাকি নেই।${neverCount > 0 ? ` তবে ${neverCount} টি সক্রিয় বিষয় এখনো শুরু হয়নি।` : ''}`,
        targetTitle: 'আজকের আদর্শ পড়ার লক্ষ্য',
        targetBody: (hrs, mins, reason) => `আজ ${hrs} ঘণ্টা (${mins} মিনিট) পড়ার লক্ষ্য রাখুন। ${reason}`,
        reasonRemaining: (remHrs) =>
          `এই সপ্তাহের টার্গেটে এখনো ${remHrs} ঘণ্টা বাকি — ভাগ করে নিলে চাপ কম থাকবে।`,
        reasonExam: (examName, days) =>
          `${examName} পরীক্ষার আর ${days} দিন বাকি — অতিরিক্ত রিভিশন প্রস্তুতি মজবুত করবে।`,
        reasonSteady: 'আপনার সাপ্তাহিক লক্ষ্য ঠিক পথেই আছে; ক্লান্ত না হয়ে ধারাবাহিকতা ধরে রাখুন।',
        topicTitle: 'টপিক Aim নজরে রাখুন',
        topicBody: (topic, subject, remMins, pct) =>
          `"${topic}" (${subject}) ${pct}% শেষ হয়েছে — সম্পন্ন করতে আর ${remMins} মিনিট বাকি।`,
        summaryHoursLabel: 'পড়ার সময়',
        summaryConfLabel: 'গড় আত্মবিশ্বাস',
        summaryWeakStrongLabel: 'শক্তিশালী বনাম দুর্বল',
        summaryProgressLabel: 'লক্ষ্য ও অগ্রগতি',
        summaryTodayWeekMeta: (todayHrMin, weekHrMin) => `আজ: ${todayHrMin} · ৭ দিন: ${weekHrMin}`,
        summaryTotalSub: (sessions, days) => `${sessions} টি সেশন (${days} সক্রিয় দিন)`,
        summaryStrongWeakMeta: (strongText, weakText) => `শক্তিশালী: ${strongText} · দুর্বল: ${weakText}`,
        summaryProgressMeta: (completed, total) => `${completed}/${total} টি বিষয়-Aim সম্পন্ন`,
        qaTitle: 'স্টাডি কোচকে প্রশ্ন করুন (বাংলা বা English)',
        qaSubtitle: 'আপনার পড়াশোনার সময়, আত্মবিশ্বাস, দুর্বল বিষয় বা পরীক্ষা নিয়ে সরাসরি লিখুন বা মুখে বলুন।',
        qaPlaceholder: 'যেমন: "কোন বিষয়টি সবচেয়ে দুর্বল?" বা "What should I study next?"',
        qaAskBtn: 'জিজ্ঞাসা করুন',
        qaSuggestedLabel: 'দ্রুত প্রশ্ন:',
        qaClearBtn: 'চ্যাট মুছুন',
        qaYouLabel: 'আপনি',
        qaCoachLabel: 'স্টাডি কোচ',
        qaQuickStartTimer: 'টাইমার শুরু',
        qaQuickLog: 'সেশন লগ',
        voiceMicAria: 'মুখে বলে স্টাডি কোচকে প্রশ্ন করুন',
        voiceListening: 'শুনছি... এখন আপনার প্রশ্ন বলুন।',
        voiceUnsupported: 'এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয় — নিচে লিখে বা দ্রুত প্রশ্ন বাছুন।',
        voiceError: 'ভয়েস পরিষ্কার শোনা যায়নি — মাইক্রোফোনের কাছে বলে চেষ্টা করুন বা টাইপ করুন।',
        unstudiedTag: '০ সেশন (এখনও লগ নেই)',
        shareTitle: 'বিষয়ভিত্তিক সময়ের ভাগ',
        shareSubtitle: 'বিষয় প্রতি বাস্তব সময় % ও গড় আত্মবিশ্বাস',
        trendTitle: 'আত্মবিশ্বাসের প্রবণতা বিশ্লেষণ',
        trendDirImproving: 'উন্নতি হচ্ছে',
        trendDirDeclining: 'কমেছে',
        trendDirSteady: 'স্থিতিশীল',
        trendInsufficient: 'আগের বনাম সাম্প্রতিক আত্মবিশ্বাসের তুলনা দেখতে কমপক্ষে ২টি সেশন লগ করুন।',
        trendOverallSummary: (earlier, recent, delta) =>
          `গড় আত্মবিশ্বাস আগের অর্ধেক (${earlier}/৫) থেকে সাম্প্রতিক অর্ধেকে (${recent}/৫) পরিবর্তিত হয়েছে (${delta})।`,
        recoveryTitle: 'স্টাডি রিকভারি ট্র্যাকার',
        recoveryStreakRisk: 'আজ স্ট্রিক ঝুঁকিতে',
        recoveryShortfallSummary: (shortfallHrMin, sessionsPerDay, blockMins, days) =>
          `সাপ্তাহিক ঘাটতি ${shortfallHrMin} — রিকভারি পরিকল্পনা: বাকি ${days} দিনে প্রতিদিন ${sessionsPerDay} × ${blockMins} মিনিট।`,
        recoveryOnTrack: 'সাপ্তাহিক পড়ার লক্ষ্য ঠিক পথেই আছে — এখন কোনো বকেয়া নেই।',
        recoveryNoWeeklyGoal: 'স্বয়ংক্রিয় রিকভারি হিসাব দেখতে হোমে সাপ্তাহিক লক্ষ্য সেট করুন।',
        recoveryTodayDeficit: (hrMin) => `আজকের নির্ধারিত লক্ষ্যে বাকি: ${hrMin}।`,
        recoveryReasonOverdue: (days) => `${days} দিন ধরে পড়া হয়নি`,
        recoveryReasonLowConf: (conf) => `কম গড় আত্মবিশ্বাস (${conf}/৫)`,
        recoveryReasonUnderAim: 'সক্রিয় বিষয় Aim-এ পিছিয়ে',
        recoveryTimerBtn: 'টাইমার',
      },
      exams: {
        title: 'পরীক্ষার কাউন্টডাউন',
        subtitle: 'আসন্ন পরীক্ষার তারিখ যোগ করুন এবং দিন ও ঘণ্টার সঠিক হিসাব দেখুন।',
        nameLabel: 'পরীক্ষা বা বিষয়ের নাম',
        namePlaceholder: 'যেমন গণিত মধ্যবর্ষ পরীক্ষা',
        dateLabel: 'পরীক্ষার তারিখ',
        addBtn: 'পরীক্ষা যোগ করুন',
        todayBadge: 'আজ',
        daysLeft: (days) => `${days} দিন বাকি`,
        dhmLeft: (days, hours, mins) => `${days}দিন ${hours}ঘণ্টা ${mins}মি বাকি`,
        dhmsLeft: (days, hours, mins, secs) =>
          `${days}দিন ${String(hours).padStart(2, '0')}ঘ ${String(mins).padStart(2, '0')}মি ${String(secs).padStart(2, '0')}সে বাকি`,
        daysAgo: (days) => `${days} দিন আগে`,
        empty: 'এখনো কোনো পরীক্ষা যোগ করা হয়নি।',
        errorName: 'পরীক্ষার নাম লিখুন।',
        errorDate: 'সঠিক তারিখ নির্বাচন করুন।',
      },
      reminders: {
        title: 'স্টাডি রিমাইন্ডার ও পুনরাবৃত্তি অ্যালার্ট',
        subtitle: 'তারিখ ও ২৪-ঘণ্টার সময় নিখুঁতভাবে যাচাই করে এবং সেশন লগ না করা পর্যন্ত সতর্ক করে।',
        subjectLabel: 'বিষয়',
        noteLabel: 'টপিক বা নোট (ঐচ্ছিক)',
        notePlaceholder: 'যেমন ১৫টি অঙ্ক অনুশীলন',
        dateLabel: 'তারিখ',
        timeLabel: 'সময়',
        repeatLabel: 'পুনরাবৃত্তি',
        repeatOptions: {
          '15': 'প্রতি ১৫ মিনিটে',
          '30': 'প্রতি ৩০ মিনিটে',
          '60': 'প্রতি ১ ঘণ্টায়',
          '0': 'একবার',
        },
        snoozedBadge: '১৫মি স্নুজ',
        addBtn: 'রিমাইন্ডার সেট করুন',
        statusDue: 'সময় হয়েছে',
        statusMissedDue: 'বাকি / লগ হয়নি',
        statusUpNextToday: 'আজ পরে',
        statusUpcoming: 'আসন্ন',
        statusDone: 'সম্পন্ন',
        dueMissedHeading: 'বাকি / লগ হয়নি',
        upNextTodayHeading: 'আজ পরে আসছে',
        upcomingHeading: 'আসন্ন দিনগুলো',
        activeScheduledHeading: 'সক্রিয় / নির্ধারিত রিমাইন্ডার',
        completedHeading: 'সম্পন্ন',
        quickPresetsLabel: 'দ্রুত বাছুন:',
        presetToday: 'আজ',
        presetTomorrow: 'আগামীকাল',
        savedConfirm: (subject, dateLabel, time) =>
          `${subject}-এর জন্য ${dateLabel} তারিখ ${time}-এ রিমাইন্ডার সেভ হয়েছে।`,
        logNowBtn: 'এখনই লগ',
        markDone: 'সম্পন্ন',
        markUndone: 'ফিরিয়ে আনুন',
        empty: 'এখনো কোনো রিমাইন্ডার সেট করা নেই।',
        errorDateTime: 'সঠিক তারিখ ও সময় নির্বাচন করুন।',
        browserNotifTitle: 'ব্রাউজার নোটিফিকেশন',
        browserNotifSub: 'রিমাইন্ডারের সময় হলে ও লগ না করা পর্যন্ত ডিভাইস/ব্রাউজারে অ্যালার্ট পান।',
        browserNotifStatusGranted: 'অনুমতি: চালু আছে',
        browserNotifStatusDenied: 'অনুমতি: ব্রাউজারে ব্লক করা',
        browserNotifStatusDefault: 'অনুমতি: এখনো চালু হয়নি',
        browserNotifStatusUnsupported: 'এই ব্রাউজার বা প্রিভিউতে সমর্থিত নয়',
        browserNotifEnableBtn: 'ব্রাউজার রিমাইন্ডার চালু করুন',
        browserNotifDisableBtn: 'বন্ধ করুন',
        browserNotifTestBtn: 'টেস্ট ব্রাউজার নোটিফিকেশন',
        browserNotifEnabledMsg: 'সক্রিয় — বাকি রিমাইন্ডার লগ না করা পর্যন্ত সতর্ক করবে এবং লগ করলে থেমে যাবে।',
        browserNotifDeniedMsg: 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন ব্লক করা — অ্যাপের ভেতরের ব্যানার চালু থাকবে।',
        browserNotifUnsupportedMsg: 'এই পরিবেশে ব্রাউজার নোটিফিকেশন API উপলব্ধ নয় — ইন-অ্যাপ রিমাইন্ডার ব্যানার আপনাকে সতর্ক করবে।',
        iframeNotice:
          'প্রিভিউ নোট: এমবেডেড প্রিভিউ আইফ্রেমের ভেতরে ব্রাউজার সিস্টেম নোটিফিকেশন সীমিত থাকে। এখানে ইন-অ্যাপ ব্যানার সাথে সাথেই সতর্ক করবে, আর সাধারণ ব্রাউজার ট্যাবে (যেমন Vercel, Netlify বা GitHub Pages) পূর্ণ ব্রাউজার নোটিফিকেশন চলবে।',
      },
      prefs: {
        title: 'টার্গেট ও কাজের চাপের সীমা',
        subtitle: 'দৈনিক অতিরিক্ত পড়ার সতর্কবার্তার সীমা নিজের মতো নির্ধারণ করুন।',
        dailyCapLabel: 'দৈনিক সতর্কতা সীমা (ঘণ্টা/দিন)',
        dailyCapHint: (weeklyHrs) => `সাপ্তাহিক সমতুল্য সীমা: ${weeklyHrs} ঘণ্টা/সপ্তাহ`,
        saveCapBtn: 'সীমা সেভ',
      },
      data: {
        title: 'ব্যাকআপ, এক্সপোর্ট ও সেটিংস',
        subtitle: 'আপনার সব তথ্য শুধুমাত্র ব্রাউজারেই সুরক্ষিত থাকে — কোনো লগইন বা সার্ভার নেই।',
        themeLabel: 'থিম',
        languageLabel: 'ভাষা',
        exportJson: 'JSON ব্যাকআপ এক্সপোর্ট',
        importJson: 'JSON ব্যাকআপ ইম্পোর্ট',
        exportCsv: 'CSV হিস্ট্রি এক্সপোর্ট',
        printSummary: 'সারাংশ প্রিন্ট',
        loadSample: 'বাস্তবসম্মত ডেমো ডেটা লোড',
        resetAll: 'সব ডেটা রিসেট',
        confirmLoadSample: 'বর্তমান তথ্য সরিয়ে একাধিক দিনের PCMB ডেমো ডেটা লোড করবেন?',
        confirmResetAll: 'সব সেশন, প্ল্যান, Aim, পরীক্ষা ও রিমাইন্ডার মুছবেন? মোছার আগে লোকাল একটি সেফটি ব্যাকআপ স্বয়ংক্রিয়ভাবে সেভ হবে।',
        localOnlyNote: 'শূন্য ব্যাকএন্ড · শূন্য API key · localStorage-এ স্বয়ংক্রিয়ভাবে সেভ হয়।',
        dangerZoneTitle: 'ডেঞ্জার জোন',
        dangerZoneSubtitle: 'সতর্কতামূলক অংশ। সব তথ্য মোছার আগে আপনার ব্রাউজারে একটি সেফটি ব্যাকআপ স্বয়ংক্রিয়ভাবে সেভ থাকে।',
        resetAckLabel: 'আমি বুঝেছি যে এতে বর্তমান সব পড়ার তথ্য মুছে যাবে।',
        confirmResetBtn: 'রিসেট নিশ্চিত করুন',
        undoResetBtn: 'রিসেট ফিরিয়ে আনুন (শেষ ডেটা পুনরুদ্ধার)',
        undoResetMeta: (sessionCount, savedTime) =>
          `শেষ রিসেট ব্যাকআপ · ${sessionCount} টি সেশন · সেভ: ${savedTime}`,
        undoBannerText: (sessionCount) =>
          `সব পড়ার তথ্য মুছে ফেলা হয়েছে। লোকাল সেফটি ব্যাকআপ সংরক্ষিত আছে (${sessionCount} টি সেশন)।`,
        dismissBanner: 'পুনরুদ্ধার বার্তা বন্ধ করুন',
      },
    },
    toasts: {
      sessionAdded: (subject, mins) => `${subject}-এ ${mins} মিনিট লগ হয়েছে।`,
      sessionUpdated: 'স্টাডি সেশন আপডেট হয়েছে।',
      sessionDeleted: 'স্টাডি সেশন মুছে ফেলা হয়েছে।',
      streamUpdated: (streamName) => `স্ট্রিম ${streamName}-এ আপডেট হয়েছে।`,
      prefsSaved: 'সতর্কতা সীমা সেভ হয়েছে।',
      customSubjectAdded: (name) => `"${name}" কাস্টম বিষয় যোগ হয়েছে।`,
      customSubjectRemoved: (name) => `"${name}" কাস্টম বিষয় সরানো হয়েছে।`,
      subjectAimSaved: 'বিষয়ভিত্তিক Aim সেভ হয়েছে।',
      subjectAimUpdated: 'বিষয়ভিত্তিক Aim আপডেট হয়েছে।',
      subjectAimDeleted: 'বিষয়ভিত্তিক Aim মুছে ফেলা হয়েছে।',
      topicAimSaved: 'টপিকভিত্তিক Aim সেভ হয়েছে।',
      topicAimUpdated: 'টপিকভিত্তিক Aim আপডেট হয়েছে।',
      topicAimDeleted: 'টপিকভিত্তিক Aim মুছে ফেলা হয়েছে।',
      timerSent: (mins) => `${mins} মিনিট পড়ার লগে পাঠানো হয়েছে। আত্মবিশ্বাস বেছে সেভ করুন।`,
      timerSentRoundedMin: '১ মিনিট (এক মিনিটের কম হওয়ায় পূর্ণসংখ্যায়) পড়ার লগে পাঠানো হয়েছে।',
      timerDone: 'ফোকাস টাইমার শেষ হয়েছে!',
      examAdded: 'পরীক্ষার কাউন্টডাউন যোগ হয়েছে।',
      examDeleted: 'পরীক্ষা মুছে ফেলা হয়েছে।',
      reminderAdded: 'রিমাইন্ডার সেট হয়েছে।',
      reminderUpdated: 'রিমাইন্ডার আপডেট হয়েছে।',
      reminderSnoozed: 'রিমাইন্ডার ১৫ মিনিটের জন্য স্নুজ হয়েছে।',
      reminderDeleted: 'রিমাইন্ডার মুছে ফেলা হয়েছে।',
      jsonExported: 'JSON ব্যাকআপ ডাউনলোড হয়েছে।',
      jsonImported: (count) => `ব্যাকআপ ইম্পোর্ট সম্পন্ন (${count} টি সেশন)।`,
      jsonImportFailed: 'সঠিক ব্যাকআপ ফাইল নয়। আগের তথ্য অপরিবর্তিত আছে।',
      csvExported: 'CSV হিস্ট্রি ডাউনলোড হয়েছে।',
      sampleLoaded: 'বাস্তবসম্মত একাধিক দিনের PCMB ডেমো ডেটা লোড হয়েছে।',
      dataReset: 'সব পড়ার তথ্য মুছে ফেলা হয়েছে। একটি লোকাল সেফটি ব্যাকআপ সেভ আছে।',
      resetRestored: 'আগের পড়ার তথ্য পুনরুদ্ধার করা হয়েছে।',
      testNotificationSent: 'টেস্ট নোটিফিকেশন পাঠানো হয়েছে!',
      testNotificationBlocked: 'এই প্রিভিউ বা ব্রাউজারে নোটিফিকেশন অনুমোদিত নয় — অ্যাপের ভেতরের ব্যানার চালু থাকবে।',
      browserNotificationsOn: 'ব্রাউজার নোটিফিকেশন চালু হয়েছে।',
      browserNotificationsOff: 'ব্রাউজার নোটিফিকেশন বন্ধ করা হয়েছে।',
      sessionRestored: (subject, mins) => `${subject} (${mins} মিনিট) আপনার স্টাডি লগে পুনরুদ্ধার করা হয়েছে।`,
      weeklyGoalSaved: (hrs) => `সাপ্তাহিক লক্ষ্য ${hrs} ঘণ্টায় আপডেট হয়েছে।`,
      weeklyGoalCleared: 'সাপ্তাহিক লক্ষ্য মুছে ফেলা হয়েছে।',
    },
  },

  hi: {
    brand: 'StudySprint',
    units: {
      hr: 'घंटा',
      hrs: 'घंटे',
      min: 'मिनट',
      mins: 'मिनट',
      day: 'दिन',
      days: 'दिन',
      session: 'सत्र',
      sessions: 'सत्र',
      xp: 'XP',
      today: 'आज',
      yesterday: 'कल',
    },
    nav: {
      desktop: {
        dashboard: 'डैशबोर्ड',
        aim: 'Aim',
        log: 'पढ़ाई के घंटे लॉग',
        search: 'खोजें और विश्लेषण',
        more: 'और',
      },
      mobile: {
        dashboard: 'होम',
        aim: 'Aim',
        log: 'लॉग',
        search: 'सर्च',
        more: 'और',
      },
      quickLogCta: 'पढ़ाई लॉग',
    },
    header: {
      streakLabel: 'स्ट्रीक',
      streakAtRisk: 'स्ट्रीक जोखिम में — आज लॉग करें',
      xpLabel: 'अंक',
      xpRuleToggleAria: 'XP और स्ट्रीक नियम देखें',
      xpRuleHint: 'प्रत्येक लॉग सत्र/विषय पर +5 XP · छूटे हुए निर्धारित दिन पर -5 XP।',
      rankLabel: 'रैंक',
      nextRankHint: (remainingXp, nextRank) => `${nextRank} के लिए ${remainingXp} XP शेष`,
      maxRankHint: 'शीर्ष रैंक प्राप्त',
      lightMode: 'लाइट',
      darkMode: 'डार्क',
      switchThemeAria: 'रंग थीम बदलें',
    },
    ranks: {
      beginner: 'शुरुआती',
      learner: 'शिक्षार्थी',
      scholar: 'विद्वान',
      sprinter: 'स्प्रिंटर',
      master: 'मास्टर',
    },
    streams: {
      title: 'स्ट्रीम और विषय प्रबंधन',
      subtitle: 'अपने विषय चुनें ताकि ड्रॉपडाउन, चार्ट और अलर्ट केवल आपके सिलेबस पर केंद्रित रहें।',
      onboardingTitle: 'अपनी स्ट्रीम चुनें',
      onboardingSub: 'चार्ट और अलर्ट से अनावश्यक विषय हटाने के लिए स्ट्रीम चुनें। आप इसे बाद में भी बदल सकते हैं।',
      skipBtn: 'PCMB डिफ़ॉल्ट रखें',
      applyBtn: 'स्ट्रीम लागू करें',
      managerTitle: 'स्ट्रीम और विषय मैनेजर',
      managerSub: 'पुराने लॉग खोए बिना प्रीसेट स्ट्रीम बदलें या व्यक्तिगत विषयों को दिखाएँ/छिपाएँ।',
      toggleSubjectsLabel: 'सक्रिय विषय (चालू/बंद करने के लिए क्लिक करें)',
      customSubjectsLabel: 'कस्टम विषय',
      addCustomPlaceholder: 'जैसे Sanskrit, Statistics',
      addCustomBtn: 'विषय जोड़ें',
      removeCustomAria: (name) => `${name} विषय हटाएँ`,
      errorCustomEmpty: 'विषय का नाम दर्ज करें।',
      errorCustomDuplicate: 'यह विषय पहले से मौजूद है।',
      activeCount: (count) => `${count} सक्रिय विषय`,
      profiles: {
        pcmb: { name: 'विज्ञान (PCMB)', desc: 'गणित, भौतिकी, रसायन, जीवविज्ञान, अंग्रेज़ी, बांग्ला, CS' },
        pcm: { name: 'विज्ञान (PCM)', desc: 'गणित, भौतिकी, रसायन, अंग्रेज़ी, बांग्ला, CS' },
        commerce: { name: 'वाणिज्य (Commerce)', desc: 'लेखाशास्त्र, अर्थशास्त्र, गणित, अंग्रेज़ी, बांग्ला, CS' },
        humanities: { name: 'मानविकी (Humanities)', desc: 'इतिहास, भूगोल, अर्थशास्त्र, अंग्रेज़ी, बांग्ला' },
        custom: { name: 'कस्टम / सभी', desc: 'सभी विषय दिखाएँ और स्वतंत्र रूप से चुनें' },
      },
    },
    sampleBanner: {
      text: 'यथार्थवादी बहु-दिवसीय PCMB डेमो डेटा लोड है (साप्ताहिक लक्ष्य, पिछले/आगामी Aim और संतुलित अलर्ट सहित)।',
      resetAction: 'खाली शुरू करें',
      dismiss: 'बंद करें',
    },
    reminderBanner: {
      duePrefix: 'बकाया रिमाइंडर:',
      overdueMessage: (subject, time) =>
        `बकाया रिमाइंडर: ${subject} (${time}) अभी तक लॉग नहीं हुआ है!`,
      snooze15: '15मि स्नूज़',
      markDone: 'पूर्ण करें',
      logNow: 'अभी लॉग करें',
      dismiss: 'बंद',
    },
    common: {
      edit: 'एडिट',
      delete: 'डिलीट',
      save: 'सेव',
      update: 'अपडेट',
      cancel: 'रद्द',
      confirm: 'पुष्टि',
      add: 'जोड़ें',
      clear: 'साफ',
      reset: 'रीसेट',
      close: 'बंद',
      logAction: 'लॉग',
      noneYet: 'अभी नहीं',
      noTopic: 'सामान्य अध्ययन',
      topicPrefix: 'टॉपिक:',
      confidenceShort: (val) => `${val}/5 विश्वास`,
      confirmDeletePrompt: 'हटाएँ?',
    },
    dashboard: {
      title7d: 'इस सप्ताह (पिछले 7 दिन)',
      title30d: 'पिछले 30 दिन',
      titleToday: 'आज',
      titleYesterday: 'कल',
      titlePickedDate: (dateLabel) => dateLabel,
      rollingNote: 'आज तक की रोलिंग वास्तविक पढ़ाई — सक्रिय Aim और साप्ताहिक लक्ष्य के साथ।',
      singleDayNote: 'केवल इस एक दिन के Aim और वास्तविक लॉग किए गए घंटों की सटीक तुलना।',
      rangeToday: 'आज',
      rangeYesterday: 'कल',
      rangePickDate: 'तिथि चुनें',
      range7d: 'पिछले 7 दिन',
      range30d: 'पिछले 30 दिन',
      pickDateLabel: 'तिथि चुनें',
      prevDayAria: 'पिछला दिन',
      nextDayAria: 'अगला दिन',
      view7d: '7-दिन',
      view30d: '30-दिन',
      targetLabel: 'लक्ष्य',
      actualLabel: 'वास्तविक पढ़ाई',
      remainingLabel: 'शेष',
      exceededLabel: 'लक्ष्य से आगे',
      todayProgressLabel: 'आज की प्रगति',
      noTargetSet: 'लक्ष्य तय नहीं',
      setAimLink: 'Aim में तय करें',
      completeSuffix: 'पूर्ण',
      quickFocusTimer: 'फोकस टाइमर',
      quickAiCoach: 'कोच से पूछें',
      logStudyBtn: '+ पढ़ाई लॉग',
      quickStart: {
        title: 'StudySprint में स्वागत है — अपने पहले स्प्रिंट के लिए तैयार',
        subtitle: 'अपना पहला अध्ययन सत्र लॉग करके बिल्कुल शून्य से शुरू करें, या तुरंत विश्लेषण देखने के लिए डेमो डेटा लोड करें।',
        logFirstBtn: '+ पढ़ाई लॉग',
        loadDemoBtn: 'डेमो डेटा लोड करें',
      },
      weeklyGoal: {
        label: 'साप्ताहिक लक्ष्य',
        createBtn: 'साप्ताहिक लक्ष्य सेट करें',
        editBtn: 'लक्ष्य बदलें',
        createTitle: 'साप्ताहिक अध्ययन लक्ष्य बनाएँ (घंटे)',
        editTitle: 'साप्ताहिक अध्ययन लक्ष्य संपादित करें (घंटे)',
        placeholder: 'जैसे 40',
        saveBtn: 'लक्ष्य सहेजें',
        errorInvalid: '0.5 से 168 घंटे के बीच मान्य साप्ताहिक लक्ष्य दर्ज करें।',
        preview: (mins, avgDailyHrs) => `${mins} मिनट · ~${avgDailyHrs} घंटे/दिन`,
        softCapHint: (dailyHrs, capHrs) =>
          `ध्यान दें: ~${dailyHrs} घंटे/दिन आपकी ${capHrs} घंटे की दैनिक सीमा से अधिक है।`,
      },
      kpi: {
        totalStudied7d: 'कुल पढ़ाई (पिछले 7 दिन)',
        totalStudied30d: 'कुल पढ़ाई (पिछले 30 दिन)',
        totalStudiedDay: (dateLabel) => `कुल पढ़ाई (${dateLabel})`,
        weakestSubject: 'सबसे कमज़ोर विषय',
        weakestHint: 'सबसे कम औसत आत्मविश्वास (बराबरी पर कम मिनट)',
        strongestSubject: 'सबसे मज़बूत विषय',
        strongestToday: 'आज',
        strongestWindow7d: '7 दिन',
        strongestWindow30d: '30 दिन',
        remainingTarget: 'शेष लक्ष्य',
        paceNeeded: (hrsPerDay) => `${hrsPerDay} घंटे/दिन गति आवश्यक`,
        paceDaysLeft: (hrsPerDay, days) => `${hrsPerDay} घंटे/दिन (${days} दिन शेष)`,
        dueTodayPace: (hrs) => `आज बाकी: ${hrs} घंटे`,
        targetReached: 'लक्ष्य पूरा हुआ',
        avgConfidence: 'औसत आत्मविश्वास',
        streakXpSub: (days, xp) => `${days} दिन स्ट्रीक · ${xp} XP`,
      },
      charts: {
        aimVsActualTitle: 'Aim बनाम वास्तविक पढ़ाई',
        aimVsActualSub: 'चुनी गई अवधि में अद्वितीय सक्रिय Aim और वास्तविक पढ़ाई की तुलना।',
        compareAimTab: 'Aim बनाम वास्तविक',
        actualStudyTab: 'वास्तविक पढ़ाई',
        barMode: 'बार',
        doughnutMode: 'वृत्त',
        progressRingsMode: 'रिंग',
        aimSeries: 'Aim',
        actualSeries: 'वास्तविक',
        dailyTitle7d: 'दैनिक अध्ययन (पिछले 7 दिन)',
        dailyTitle30d: 'दैनिक अध्ययन (पिछले 30 दिन)',
        dailySub: 'आज सहित हर कैलेंडर दिन में लॉग किए गए घंटे।',
        confidenceTitle: 'विषय के अनुसार औसत आत्मविश्वास',
        confidenceSub: 'पूरा विवरण नीचे देखने के लिए किसी भी बार पर टैप करें (मोबाइल पर कोई ओवरलैप नहीं)।',
        confidenceSeries: 'औसत आत्मविश्वास',
        confidenceListTitle: 'विषय आत्मविश्वास स्कोर (1–5)',
        hoursAxis: 'घंटे',
        emptyChart: 'चार्ट देखने के लिए कोई सत्र लॉग करें या डेमो डेटा लोड करें।',
        loadSampleCta: 'डेमो डेटा लोड',
        logFirstCta: '+ पढ़ाई लॉग',
        sessionCountTip: (count) => `${count} सत्र`,
        selectedDetailsTitle: 'चयनित विषय विवरण',
        selectedDayTitle: 'चयनित दिन विवरण',
        tapBarHint: 'नीचे सटीक घंटे और तुलना देखने के लिए किसी बार पर टैप करें।',
        closeDetails: 'विवरण बंद करें',
        noAimSetShort: 'कोई Aim नहीं',
        noAimShowingActual: 'कोई लक्ष्य निर्धारित नहीं — वास्तविक पढ़ाई के घंटे दिखाए जा रहे हैं',
        aimCompletionPct: (pct) => `Aim का ${pct}%`,
        aimSummary: (actualHrMin, aimHrMin) => `${actualHrMin} / ${aimHrMin}`,
        surplusNote: (hrMin) => `+${hrMin} आगे`,
        remainingNote: (hrMin) => `${hrMin} शेष`,
        subjectTimeTitle: 'विषय के अनुसार अध्ययन समय',
        subjectTimeSub: 'चुनी गई अवधि में प्रत्येक विषय के कुल घंटे और हिस्सा। विवरण के लिए बार पर टैप करें।',
        sharePctLabel: (pct) => `${pct}% हिस्सा`,
        breakdownTitle: 'विषयवार विवरण',
        colSubject: 'विषय',
        colAim: 'Aim',
        colActual: 'वास्तविक',
        colDiff: 'अंतर',
        colProgress: 'लक्ष्य बनाम वास्तविक',
        colRemaining: 'शेष',
        colConf: 'आत्मविश्वास',
        targetMetShort: 'पूर्ण',
        hoursLeftShort: (hrs) => `${hrs}घं शेष`,
        hoursAheadShort: (hrs) => `+${hrs}घं आगे`,
      },
      examCountdown: {
        title: 'परीक्षा काउंटडाउन',
        subtitle: 'हर सेकंड लाइव अपडेट और आगामी परीक्षाओं के लिए रिवीज़न चेतावनी सीधे होम पर।',
        todayUrgent: 'आज · परीक्षा का दिन · अंतिम रिवीज़न',
        urgentBadge: 'तत्काल (<= 7 दिन) · अभी रिवीज़न करें',
        soonBadge: 'नज़दीक (<= 30 दिन) · रिवीज़न प्लान करें',
        daysLeft: (days) => `${days} दिन शेष`,
        dhmLeft: (days, hours, mins) => `${days}दि ${hours}घं ${mins}मि शेष`,
        dhmsLeft: (days, hours, mins, secs) =>
          `${days}दि ${String(hours).padStart(2, '0')}घं ${String(mins).padStart(2, '0')}मि ${String(secs).padStart(2, '0')}से शेष`,
        manageBtn: 'परीक्षाएँ प्रबंधित करें',
        addExamBtn: 'परीक्षा तिथि जोड़ें',
        emptyHint: 'अभी कोई आगामी परीक्षा सेट नहीं है — काउंटडाउन देखने के लिए तिथि जोड़ें।',
      },
      alerts: {
        title: 'स्मार्ट अलर्ट और एक्शन कोच',
        subtitle: 'अधिकतम 4 सर्वोच्च-प्राथमिकता अलर्ट — रिमाइंडर, रिवीज़न अंतराल, साप्ताहिक गति और कमज़ोर विषय।',
        summaryGoingWell: 'बढ़िया चल रहा है',
        summaryWeakest: 'सबसे कमज़ोर विषय',
        summaryInactive: '2+ दिन से नहीं पढ़ा',
        summaryNone: 'अभी कोई नहीं',
        shortfallWeek: (hrs, mins) =>
          `इस सप्ताह के लक्ष्य से अभी ${hrs} घंटे कम हैं (${mins} मिनट)।`,
        shortfallMonth: (hrs, mins) =>
          `30-दिन के लक्ष्य से अभी ${hrs} घंटे कम हैं (${mins} मिनट)।`,
        shortfallDay: (hrs, mins) =>
          `इस तिथि के लक्ष्य को पूरा करने में ${hrs} घंटे (${mins} मिनट) बाकी हैं।`,
        noTargetAlert: 'अभी कोई लक्ष्य तय नहीं है। ऊपर साप्ताहिक लक्ष्य या Aim टैब में विषय Aim सेट करें।',
        praiseWeek: (actualHrs, targetHrs) =>
          `शानदार गति — आपने इस सप्ताह ${actualHrs} घंटे पढ़कर ${targetHrs} घंटे का लक्ष्य पूरा किया।`,
        praiseMonth: (actualHrs, targetHrs) =>
          `बेहतरीन निरंतरता — 30 दिनों में ${actualHrs} घंटे पढ़कर ${targetHrs} घंटे का लक्ष्य प्राप्त किया।`,
        praiseDay: (actualHrs, targetHrs) =>
          `दिन का लक्ष्य पूरा — ${targetHrs} घंटे के लक्ष्य पर ${actualHrs} घंटे पढ़ाई दर्ज।`,
        dueReminderAlert: (subject, time) =>
          `देय रिमाइंडर (${time}): आज ${subject} में 0 सत्र लॉग हुए हैं — स्प्रिंट शुरू करें या पूर्ण करें।`,
        goalReachedPrompt: (actualHrs, targetHrs) =>
          `साप्ताहिक लक्ष्य पूरा (${actualHrs} / ${targetHrs} घंटे)! गति बनाए रखें या अगले सप्ताह का लक्ष्य बढ़ाएँ।`,
        weakestFocusMsg: (subject, conf, hrMin) =>
          `${subject} सबसे कमज़ोर विषय है (${conf}/5 विश्वास, ${hrMin}) — फोकस टाइमर चलाएँ या अभ्यास सत्र लॉग करें।`,
        tagReminder: 'देय रिमाइंडर',
        tagGoal: 'लक्ष्य शेष',
        tagOnTrack: 'लक्ष्य पूरा',
        tagOverdue: 'रिवीज़न',
        tagUnstudied: 'अछूता',
        tagCoach: 'कोच सलाह',
        tagWeakest: 'कमज़ोर विषय',
        actionLogBtn: '+ लॉग',
        actionTimerBtn: 'फोकस टाइमर',
        actionEditGoalBtn: 'लक्ष्य बदलें',
        overdueAlertMsg: (subject, days, lastDate, conf) =>
          days === null || !lastDate
            ? `${subject} में अभी 0 सत्र लॉग हैं — पहला सत्र शुरू करें।`
            : days === 2
              ? `${subject} का रिवीज़न करें — 2 दिन का अंतराल (${lastDate}${conf ? `, ${conf}/5` : ''})।`
              : `${subject} पहले दोहराएं — ${days} दिन का अंतराल (${lastDate}${conf ? `, ${conf}/5` : ''})।`,
        dateUnstudiedAlertMsg: (subject, dateLabel) =>
          `${dateLabel} को ${subject} नहीं पढ़ा गया — अगले दिन अतिरिक्त समय दें।`,
        recencyTitle: 'विषय ताज़गी ट्रैकर',
        recencyToday: 'आज',
        recencyYesterday: '1 दिन पहले',
        recencyDaysAgo: (days) => `${days} दिन पहले`,
        recencyDue: '2 दिन अंतराल · योजना',
        recencyUrgent: '3+ दिन अंतराल · पहले दोहराएं',
        recencyNever: '0घं · पहला सत्र',
        neverShort: '0घं',
        noActiveAlerts: 'सब संतुलित है — लाइव कोचिंग के लिए सत्र लॉग करें या लक्ष्य तय करें।',
      },
    },
    aim: {
      title: 'विषय और टॉपिक Aim',
      subtitle: 'साप्ताहिक, विषय और टॉपिक लक्ष्य तय करें तथा वास्तविक पढ़ाई के साथ सीधी तुलना देखें।',
      weeklyGoalTitle: '7-दिन का साप्ताहिक अध्ययन लक्ष्य',
      weeklyGoalSub: 'सीधे होम डैशबोर्ड के शेष लक्ष्य और दैनिक रिकवरी गति के साथ सिंक रहता है।',
      weeklyGoalUnset: 'अभी कोई साप्ताहिक लक्ष्य सेट नहीं है — प्रीसेट चुनें या कस्टम घंटे दर्ज करें।',
      streamToggleTitle: 'मेरे सक्रिय विषय और स्ट्रीम',
      streamShowBtn: 'विषय चुनें',
      streamHideBtn: 'छिपाएँ',
      directSubjectsSub: 'किसी भी विषय पर क्लिक करके सीधे चुनें या हटाएँ, स्ट्रीम प्रीसेट चुनें, या कस्टम विषय जोड़ें।',
      scopeAll: 'सभी समय',
      scope7d: 'पिछले 7 दिन',
      scope30d: 'पिछले 30 दिन',
      scopeNoteAll: 'सामान्य Aim सभी तिथियों से और तिथि-आधारित Aim अपनी निश्चित अवधि से तुलना करते हैं।',
      scopeNote7d: 'सामान्य Aim पिछले 7 दिनों से और तिथि-आधारित Aim अपनी अवधि से तुलना करते हैं।',
      scopeNote30d: 'सामान्य Aim पिछले 30 दिनों से और तिथि-आधारित Aim अपनी अवधि से तुलना करते हैं।',
      subjectSectionTitle: 'विषय Aim',
      subjectSectionSub: 'आज, आगामी, पिछले और सामान्य खंडों में स्पष्ट रूप से व्यवस्थित।',
      topicSectionTitle: 'टॉपिक Aim',
      topicSectionSub: 'किसी विशेष टॉपिक के लिए मिनट या घंटे में लक्ष्य।',
      unifiedFormTitle: 'Aim जोड़ें',
      unifiedFormEditTitle: 'Aim संपादित करें',
      unifiedFormSub: 'विषय चुनें, चाहें तो टॉपिक लिखें (या विषय-स्तर के लक्ष्य के लिए खाली छोड़ें), घंटे व मिनट दर्ज करें, और वैकल्पिक तिथियाँ चुनें।',
      addUnifiedAimBtn: 'Aim जोड़ें',
      updateUnifiedAimBtn: 'Aim अपडेट करें',
      quickPickSubjectLabel: 'सक्रिय विषय:',
      selectSubject: 'विषय चुनें',
      targetHoursLabel: 'लक्ष्य घंटे',
      targetHoursPlaceholder: 'जैसे 6',
      hoursFieldLabel: 'घंटे',
      minutesFieldLabel: 'मिनट',
      hoursPlaceholder: '0',
      minutesPlaceholder: '45',
      liveTotalPreview: (hrMin, decHrs, totalMins) =>
        `कुल: ${hrMin} (${decHrs} घंटे · ${totalMins} मिनट)`,
      optionalDatesLabel: 'वैकल्पिक तिथि या तिथि सीमा',
      fromDateLabel: 'प्रारंभ तिथि',
      toDateLabel: 'अंतिम तिथि',
      singleDateHint: 'सामान्य लक्ष्य के लिए खाली छोड़ें, या 1 दिन के लिए केवल प्रारंभ तिथि चुनें।',
      generalScopeTag: 'सामान्य सीमा',
      clearDatesBtn: 'तिथियाँ साफ करें',
      topicNameLabel: 'टॉपिक',
      topicNamePlaceholder: 'जैसे Logarithm',
      topicOptionalPlaceholder: 'जैसे Logarithm (खाली छोड़ें = विषय Aim)',
      topicOptionalHint: 'वैकल्पिक — खाली छोड़ने पर सामान्य विषय Aim बनता है; टॉपिक लिखने पर सटीक टॉपिक प्रगति ट्रैक होती है।',
      addSubjectAimBtn: 'विषय Aim जोड़ें',
      updateSubjectAimBtn: 'विषय Aim अपडेट',
      addTopicAimBtn: 'टॉपिक Aim जोड़ें',
      updateTopicAimBtn: 'टॉपिक Aim अपडेट',
      aimListTitle: 'आपके अध्ययन लक्ष्य (Aims)',
      filterAllAims: 'सभी',
      filterSubjectAims: 'विषय',
      filterTopicAims: 'टॉपिक',
      subjectAimBadge: 'विषय Aim',
      topicAimBadge: 'टॉपिक Aim',
      aimLabel: 'लक्ष्य',
      actualLabel: 'वास्तविक',
      remainingLabel: 'शेष',
      surplusLabel: 'अतिरिक्त पढ़ाई',
      statusNotStarted: 'शुरू नहीं',
      statusInProgress: 'प्रगति पर',
      statusCompleted: 'पूर्ण',
      emptySubjectAims: 'अभी कोई विषय Aim नहीं है। ऊपर घंटे और मिनट दर्ज कर लक्ष्य जोड़ें।',
      emptyTopicAims: 'अभी कोई टॉपिक Aim नहीं है। उदाहरण: गणित — Logarithm 2 घंटे 0 मिनट।',
      emptyAllAims: 'अभी कोई Aim नहीं है। ऊपर Aim जोड़ें फ़ॉर्म से विषय या टॉपिक लक्ष्य तय करें।',
      exactMatchNote: 'टॉपिक मिलान बिल्कुल सटीक (ट्रिम व केस-इनसेंसिटिव) होता है, इसलिए "Log" कभी "Logarithm" से नहीं टकराता।',
      groupToday: 'आज के Aim',
      groupUpcoming: 'आगामी और तिथि-सीमा Aim',
      groupPast: 'पिछले Aim',
      groupGeneral: 'सामान्य Aim (बिना तिथि)',
      pastExceeded: 'लक्ष्य से आगे',
      pastCompleted: 'पूर्ण',
      pastMissed: 'अपूर्ण',
      setReminderBtn: 'रिमाइंडर',
      topicSuggestionsLabel: 'लॉग किए गए टॉपिक:',
      paceWarningTitle: 'उच्च दैनिक लक्ष्य सूचना',
      paceWarningBody: (dailyHrs, capHrs) =>
        `यह औसतन ~${dailyHrs} घंटे/दिन है, जो आपकी स्वस्थ सीमा (${capHrs} घंटे/दिन) से अधिक है। बदलें या सेव की पुष्टि करें।`,
      paceConfirmSaveBtn: 'पुष्टि और सेव करें',
      paceAdjustBtn: 'लक्ष्य बदलें',
      errors: {
        subjectRequired: 'कृपया एक विषय चुनें।',
        targetPositive: 'कुल लक्ष्य 0 मिनट से अधिक होना चाहिए।',
        targetWholeNonNeg: 'घंटे और मिनट में 0 या धनात्मक पूर्ण संख्या दर्ज करें।',
        dateOrderInvalid: 'अंतिम तिथि प्रारंभ तिथि के बराबर या बाद की होनी चाहिए।',
        subjectAimDuplicate: 'इस विषय और तिथि सीमा का Aim पहले से मौजूद है। नीचे एडिट करें।',
        topicRequired: 'कृपया टॉपिक का नाम लिखें।',
        topicAimDuplicate: 'इस विषय, टॉपिक और तिथि सीमा का Aim पहले से मौजूद है। नीचे एडिट करें।',
      },
    },
    log: {
      heading: 'वास्तविक पढ़ाई के घंटे लॉग करें',
      subheading: 'पूरी की गई पढ़ाई दर्ज करें। मिनट और आत्मविश्वास शुरू में खाली रहते हैं।',
      editingBanner: (subject, date) => `सत्र एडिट किया जा रहा है: ${subject} · ${date}`,
      cancelEdit: 'एडिट रद्द',
      dateLabel: 'तिथि',
      subjectLabel: 'विषय',
      subjectPlaceholder: 'विषय चुनें',
      topicLabel: 'पढ़ा गया टॉपिक',
      optionalTag: 'वैकल्पिक',
      topicPlaceholder: 'जैसे Logarithm, प्रकाशिकी',
      durationLabel: 'अध्ययन समय',
      hoursLabel: 'घंटे',
      minutesFieldLabel: 'मिनट',
      hoursPlaceholder: '0',
      minutesPlaceholder: '45',
      liveConversion: (hrMin, totalMins, decHrs) => `${hrMin} = ${totalMins} मिनट (${decHrs} घंटे)`,
      quickMinutesLabel: 'त्वरित चुनें',
      confidenceLabel: 'आत्मविश्वास (1 से 5)',
      confidenceLevels: {
        1: 'बहुत कम',
        2: 'कम',
        3: 'मध्यम',
        4: 'अच्छा',
        5: 'पूर्ण पकड़',
      },
      submitBtn: 'अध्ययन सत्र सेव करें',
      updateBtn: 'सत्र अपडेट करें',
      savedHeading: 'सहेजे गए अध्ययन सत्र',
      savedCount: (count) => `${count} रिकॉर्ड · तिथि के अनुसार समूहबद्ध`,
      dateGroupCount: (hrs, count) => `${hrs} घंटे · ${count} सत्र`,
      todayEmptyGroup: 'आज अभी कोई सत्र लॉग नहीं हुआ',
      emptyList: 'अभी कोई सत्र सहेजा नहीं गया है। पहला सत्र दर्ज करने के लिए ऊपर फॉर्म भरें।',
      duplicateAllowCheck: 'फिर भी सहेजें (जानबूझकर दोहराई गई प्रविष्टि की पुष्टि करें)',
      undoDeleteBanner: (subject, mins) => `${subject} (${mins} मिनट) हटाया गया`,
      undoDeleteCountdown: (seconds) => `वापस लाने का समय: ${seconds} सेकंड`,
      undoDeleteBtn: 'वापस लाएँ',
      errors: {
        dateRequired: 'कृपया अध्ययन तिथि चुनें।',
        dateInvalid: 'एक मान्य तिथि दर्ज करें।',
        dateFuture: 'वास्तविक अध्ययन लॉग में भविष्य की तिथि मान्य नहीं है।',
        subjectRequired: 'कृपया एक विषय चुनें।',
        minutesRequired: 'कृपया पढ़े गए घंटे या मिनट दर्ज करें।',
        minutesInteger: 'घंटे और मिनट में 0 या धनात्मक पूर्ण संख्या दर्ज करें।',
        minutesRange: 'कुल अध्ययन समय 1 मिनट से 24 घंटे (1440 मिनट) के बीच होना चाहिए।',
        confidenceRequired: 'कृपया 1 से 5 के बीच आत्मविश्वास चुनें।',
        duplicateEntry:
          'एक समान सत्र (वही तिथि, विषय, टॉपिक, मिनट और आत्मविश्वास) पहले से सहेजा हुआ है। यदि यह अलग सत्र है तो नीचे दिए बॉक्स पर टिक करें।',
      },
    },
    search: {
      title: 'डेटा, खोज और विश्लेषण',
      subtitle: 'अवधि, विषय, आत्मविश्वास और टॉपिक के अनुसार पूरा इतिहास खोजें।',
      presets: {
        '7d': '7 दिन',
        '30d': '30 दिन',
        '1y': '1 वर्ष',
        '5y': '5 वर्ष',
        all: 'सभी तिथियाँ',
      },
      keywordLabel: 'टॉपिक या कीवर्ड खोजें',
      keywordPlaceholder: 'जैसे logarithm, प्रकाश (कॉमा से अलग करें)',
      subjectLabel: 'विषय',
      allSubjects: 'सभी विषय',
      confidenceLabel: 'आत्मविश्वास',
      allConfidence: 'सभी रेटिंग',
      fromDateLabel: 'प्रारंभ तिथि',
      toDateLabel: 'अंतिम तिथि',
      clearFilters: 'फ़िल्टर रीसेट',
      summaryRecords: 'मिलने वाले रिकॉर्ड',
      summaryTotalTime: 'फ़िल्टर कुल समय',
      summaryAvgConfidence: 'औसत आत्मविश्वास',
      emptyNoData: 'अभी कोई रिकॉर्ड नहीं है। विश्लेषण देखने के लिए पहला सत्र लॉग करें।',
      emptyNoMatches: 'आपके फ़िल्टर से कोई सत्र मेल नहीं खाता। अवधि बढ़ाएँ या फ़िल्टर रीसेट करें।',
      logFirstBtn: 'सत्र लॉग करें',
      dateOrderError: 'प्रारंभ तिथि अंतिम तिथि से पहले या बराबर होनी चाहिए।',
    },
    more: {
      title: 'टूल और सेटिंग्स',
      subtitle: 'फोकस टाइमर, नियम-आधारित स्टडी कोच, परीक्षा काउंटडाउन, रिमाइंडर और बैकअप।',
      sections: {
        timer: 'टाइमर',
        coach: 'कोच',
        exams: 'परीक्षा',
        reminders: 'रिमाइंडर',
        stream: 'स्ट्रीम',
        data: 'बैकअप',
      },
      timer: {
        title: 'फोकस स्टडी टाइमर',
        subtitle: 'टाइमस्टैम्प-सटीक स्टॉपवॉच, ब्रेक विराम और काउंटडाउन — बैकग्राउंड टैब में भी समय बिल्कुल सटीक।',
        stopwatch: 'स्टॉपवॉच',
        pomodoro: 'पोमोडोरो (25मि)',
        deepFocus: 'डीप फोकस (45मि)',
        custom: 'कस्टम',
        customMinsLabel: 'मिनट',
        customFormatPreview: (hrMin, mins) => `बराबर ${hrMin} (${mins} मिनट)`,
        subjectTagLabel: 'विषय (वैकल्पिक)',
        subjectTagNone: 'बाद में लॉग में चुनें',
        start: 'शुरू',
        pauseBreak: 'रोकें (ब्रेक लें)',
        resume: 'जारी',
        reset: 'रीसेट',
        breakElapsedLabel: (clock) => `ब्रेक पर · ${clock}`,
        totalBreakNote: (hrMin) => `कुल ब्रेक समय: ${hrMin}`,
        sendToLog: (mins) => `पूरा कर लॉग करें (${mins} मिनट)`,
        sendToLogDisabled: 'मिनट रिकॉर्ड करने के लिए टाइमर शुरू करें',
        elapsedLabel: 'बीता हुआ समय',
        remainingLabel: 'शेष समय',
        completedNote: 'फोकस काउंटडाउन पूरा हुआ! इन मिनटों को सीधे लॉग में भेजें।',
        backgroundAccurateNote: 'डिवाइस के वास्तविक टाइमस्टैम्प का उपयोग करता है — टैब बदलने पर सटीकता नहीं जाती।',
      },
      coach: {
        title: 'स्मार्ट स्टडी कोच (नियम-आधारित)',
        subtitle: 'बिना किसी बाहरी API के आपके ब्राउज़र डेटा से तैयार सटीक नियम-आधारित सुझाव।',
        emptyPrompt: 'व्यक्तिगत सुझाव पाने के लिए कम से कम एक सत्र लॉग करें या डेमो डेटा लोड करें।',
        nextStepLabel: 'अगला ठोस अध्ययन कदम',
        nextStepAction: (subject, topic, hrMin, mins) =>
          `${subject}${topic ? ` (${topic})` : ''} पढ़ें — ${hrMin} (${mins} मिनट)`,
        nextStepReasonOverdue: (days) =>
          `${days} दिनों से यह विषय नहीं पढ़ा गया है — एक छोटा रिवीज़न याददाश्त ताज़ा रखेगा।`,
        nextStepReasonWeakest: (conf) =>
          `अभी सबसे कम आत्मविश्वास (${conf}/5) इसी विषय में है। अभ्यास से सबसे तेज़ सुधार मिलेगा।`,
        nextStepReasonTopic: (pct, remHrMin) =>
          `${pct}% पहले ही पूरा है और केवल ${remHrMin} शेष हैं — इसे पूरा करते ही टॉपिक Aim समाप्त होगा।`,
        nextStepReasonExam: (examName, days) =>
          `${examName} परीक्षा ${days === 0 ? 'आज है' : `में ${days} दिन शेष हैं`} — सक्रिय रिवीज़न को प्राथमिकता दें।`,
        nextStepReasonSteady: 'सभी सक्रिय विषयों की गति संतुलित है — आज भी निरंतरता बनाए रखें।',
        startTimerCta: 'फोकस टाइमर शुरू करें',
        logStepCta: 'सत्र लॉग करें',
        yesterdayNote: (hrsMin) => `कल की पढ़ाई: ${hrsMin}।`,
        unstudiedListNote: (names, extraCount) =>
          `अभी शुरू नहीं हुए: ${names}${extraCount > 0 ? ` (+${extraCount} और)` : ''}।`,
        todayVsAvgTitle: 'आज बनाम पिछले दिन',
        todayHigher: (todayHrs, avgHrs, diffMins) =>
          `आज आपने ${todayHrs} घंटे पढ़ाई की — पिछले 6 दिनों के औसत (${avgHrs} घंटे/दिन) से ${diffMins} मिनट अधिक।`,
        todayLower: (todayHrs, avgHrs, diffMins) =>
          `आज आपने ${todayHrs} घंटे पढ़ाई की — पिछले 6 दिनों के औसत (${avgHrs} घंटे/दिन) से ${diffMins} मिनट कम। एक छोटा स्प्रिंट अंतर भर देगा।`,
        todayEqual: (todayHrs) =>
          `संतुलित गति: आज के ${todayHrs} घंटे आपके पिछले 6 दिनों के औसत के बराबर हैं।`,
        todayZero: (avgHrs) =>
          `आज अभी कोई सत्र लॉग नहीं हुआ है। आपका हालिया औसत ${avgHrs} घंटे/दिन है — 25 मिनट के फोकस से शुरुआत करें।`,
        sevenDayAvgLabel: (hrMin) => `7-दिन औसत: ${hrMin}/दिन`,
        activeDayAvgLabel: (hrMin, activeDays) => `सक्रिय दिन औसत: ${hrMin}/दिन (${activeDays} दिन)`,
        weakestTitle: 'प्राथमिकता रिवीज़न विषय',
        weakestBody: (subject, conf, hrs, recMins) =>
          `पिछले 7 दिनों में ${subject} का औसत आत्मविश्वास सबसे कम है (${conf}/5, ${hrs} घंटे)। ${recMins} मिनट का रिवीज़न सत्र तय करें।`,
        strongestTitle: 'सबसे मज़बूत गति',
        strongestBody: (subject, conf, hrs) =>
          `इस सप्ताह ${subject} शीर्ष पर है (${conf}/5 औसत आत्मविश्वास, ${hrs} घंटे)। हल्का रिवीज़न जारी रखें।`,
        inactiveTitle: 'निष्क्रिय विषय जाँच',
        inactiveBody: (list, neverCount) =>
          `2+ दिनों से बाकी: ${list}।${neverCount > 0 ? ` साथ ही ${neverCount} सक्रिय विषय अभी शुरू नहीं हुए हैं।` : ''}`,
        inactiveClear: (neverCount) =>
          `बढ़िया संतुलन — कोई भी सक्रिय विषय 2+ दिनों से नहीं छूटा है।${neverCount > 0 ? ` ${neverCount} सक्रिय विषय अभी शुरू होने बाकी हैं।` : ''}`,
        targetTitle: 'आज का अनुशंसित लक्ष्य',
        targetBody: (hrs, mins, reason) => `आज ${hrs} घंटे (${mins} मिनट) पढ़ने का लक्ष्य रखें। ${reason}`,
        reasonRemaining: (remHrs) =>
          `इस सप्ताह के लक्ष्य में अभी ${remHrs} घंटे शेष हैं — बराबर बाँटने से दबाव कम रहेगा।`,
        reasonExam: (examName, days) =>
          `${examName} परीक्षा में ${days} दिन शेष हैं — अतिरिक्त रिवीज़न याददाश्त मज़बूत करेगा।`,
        reasonSteady: 'आपका साप्ताहिक लक्ष्य सही दिशा में है; बिना थके नियमितता बनाए रखें।',
        topicTitle: 'टॉपिक Aim पर ध्यान',
        topicBody: (topic, subject, remMins, pct) =>
          `"${topic}" (${subject}) ${pct}% पूरा हुआ है — समाप्त करने के लिए ${remMins} मिनट बाकी हैं।`,
        summaryHoursLabel: 'अध्ययन समय',
        summaryConfLabel: 'औसत आत्मविश्वास',
        summaryWeakStrongLabel: 'मज़बूत बनाम कमज़ोर',
        summaryProgressLabel: 'लक्ष्य और प्रगति',
        summaryTodayWeekMeta: (todayHrMin, weekHrMin) => `आज: ${todayHrMin} · 7 दिन: ${weekHrMin}`,
        summaryTotalSub: (sessions, days) => `${sessions} सत्र (${days} सक्रिय दिन)`,
        summaryStrongWeakMeta: (strongText, weakText) => `मज़बूत: ${strongText} · कमज़ोर: ${weakText}`,
        summaryProgressMeta: (completed, total) => `${completed}/${total} विषय Aim पूर्ण`,
        qaTitle: 'स्टडी कोच से पूछें (English या বাংলা)',
        qaSubtitle: 'अपने अध्ययन समय, आत्मविश्वास, कमज़ोर विषयों या परीक्षाओं के बारे में सीधे लिखें या बोलकर पूछें।',
        qaPlaceholder: 'जैसे "Which subject is weakest?" या "কোন বিষয়টি দুর্বল?"',
        qaAskBtn: 'कोच से पूछें',
        qaSuggestedLabel: 'त्वरित प्रश्न:',
        qaClearBtn: 'साफ करें',
        qaYouLabel: 'आप',
        qaCoachLabel: 'स्टडी कोच',
        qaQuickStartTimer: 'टाइमर शुरू करें',
        qaQuickLog: 'सत्र लॉग करें',
        voiceMicAria: 'बोलकर स्टडी कोच से पूछें',
        voiceListening: 'सुन रहे हैं... अपना प्रश्न बोलें।',
        voiceUnsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है — नीचे टाइप करें या त्वरित प्रश्न चुनें।',
        voiceError: 'आवाज़ स्पष्ट नहीं मिली — माइक के पास बोलें या नीचे टाइप करें।',
        unstudiedTag: '0 सत्र (लॉग नहीं)',
        shareTitle: 'विषय समय हिस्सा विवरण',
        shareSubtitle: 'प्रति विषय वास्तविक समय % व औसत आत्मविश्वास',
        trendTitle: 'आत्मविश्वास रुझान विश्लेषण',
        trendDirImproving: 'सुधार हो रहा है',
        trendDirDeclining: 'गिरावट',
        trendDirSteady: 'स्थिर',
        trendInsufficient: 'पिछले बनाम हालिया आत्मविश्वास की तुलना के लिए कम से कम 2 सत्र लॉग करें।',
        trendOverallSummary: (earlier, recent, delta) =>
          `औसत आत्मविश्वास पहले भाग (${earlier}/5) से हालिया भाग (${recent}/5) में बदला है (${delta})।`,
        recoveryTitle: 'अध्ययन रिकवरी ट्रैकर',
        recoveryStreakRisk: 'आज स्ट्रीक जोखिम में',
        recoveryShortfallSummary: (shortfallHrMin, sessionsPerDay, blockMins, days) =>
          `साप्ताहिक कमी ${shortfallHrMin} — रिकवरी योजना: बचे ${days} दिनों में रोज़ ${sessionsPerDay} × ${blockMins} मिनट।`,
        recoveryOnTrack: 'साप्ताहिक लक्ष्य समय पर है — अभी कोई बकाया नहीं है।',
        recoveryNoWeeklyGoal: 'स्वतः रिकवरी गति देखने के लिए होम पर साप्ताहिक लक्ष्य सेट करें।',
        recoveryTodayDeficit: (hrMin) => `आज के निर्धारित लक्ष्य में शेष: ${hrMin}।`,
        recoveryReasonOverdue: (days) => `${days} दिनों से नहीं पढ़ा गया`,
        recoveryReasonLowConf: (conf) => `कम औसत विश्वास (${conf}/5)`,
        recoveryReasonUnderAim: 'सक्रिय विषय Aim में पीछे',
        recoveryTimerBtn: 'टाइमर',
      },
      exams: {
        title: 'परीक्षा काउंटडाउन',
        subtitle: 'आगामी परीक्षा की तिथियाँ जोड़ें और दिन व घंटे की सीधी गिनती देखें।',
        nameLabel: 'परीक्षा या विषय का नाम',
        namePlaceholder: 'जैसे गणित अर्धवार्षिक परीक्षा',
        dateLabel: 'परीक्षा तिथि',
        addBtn: 'परीक्षा जोड़ें',
        todayBadge: 'आज',
        daysLeft: (days) => `${days} दिन शेष`,
        dhmLeft: (days, hours, mins) => `${days}दि ${hours}घं ${mins}मि शेष`,
        dhmsLeft: (days, hours, mins, secs) =>
          `${days}दि ${String(hours).padStart(2, '0')}घं ${String(mins).padStart(2, '0')}मि ${String(secs).padStart(2, '0')}से शेष`,
        daysAgo: (days) => `${days} दिन पहले`,
        empty: 'अभी कोई परीक्षा नहीं जोड़ी गई है।',
        errorName: 'परीक्षा का नाम दर्ज करें।',
        errorDate: 'मान्य तिथि चुनें।',
      },
      reminders: {
        title: 'सतत अध्ययन रिमाइंडर',
        subtitle: 'पूर्ण स्थानीय तिथि व 24-घंटे का समय जाँचता है और विषय लॉग होने तक दोहराता रहता है।',
        subjectLabel: 'विषय',
        noteLabel: 'टॉपिक या नोट (वैकल्पिक)',
        notePlaceholder: 'जैसे 15 अभ्यास प्रश्न हल करें',
        dateLabel: 'तिथि',
        timeLabel: 'समय',
        repeatLabel: 'दोहराव अंतराल',
        repeatOptions: {
          '15': 'हर 15 मिनट',
          '30': 'हर 30 मिनट',
          '60': 'हर 1 घंटा',
          '0': 'एक बार',
        },
        snoozedBadge: '15मि स्नूज़',
        addBtn: 'रिमाइंडर सेट करें',
        statusDue: 'समय हो गया',
        statusMissedDue: 'बकाया / लॉग नहीं हुआ',
        statusUpNextToday: 'आज बाद में',
        statusUpcoming: 'आगामी',
        statusDone: 'पूर्ण',
        dueMissedHeading: 'बकाया / लॉग नहीं हुआ',
        upNextTodayHeading: 'आज बाद में आने वाले',
        upcomingHeading: 'आगामी दिन',
        activeScheduledHeading: 'सक्रिय / निर्धारित रिमाइंडर',
        completedHeading: 'पूर्ण',
        quickPresetsLabel: 'त्वरित चुनें:',
        presetToday: 'आज',
        presetTomorrow: 'कल',
        savedConfirm: (subject, dateLabel, time) =>
          `${subject} के लिए ${dateLabel} (${time}) का रिमाइंडर सहेजा गया।`,
        logNowBtn: 'अभी लॉग करें',
        markDone: 'पूर्ण',
        markUndone: 'वापस लें',
        empty: 'अभी कोई रिमाइंडर निर्धारित नहीं है।',
        errorDateTime: 'मान्य तिथि और समय चुनें।',
        browserNotifTitle: 'ब्राउज़र नोटिफिकेशन',
        browserNotifSub: 'तय समय पर डेस्कटॉप/मोबाइल अलर्ट पाएं और सत्र लॉग होने तक दोहराव प्राप्त करें।',
        browserNotifStatusGranted: 'अनुमति: सक्रिय',
        browserNotifStatusDenied: 'अनुमति: ब्राउज़र में अवरुद्ध',
        browserNotifStatusDefault: 'अनुमति: अभी सक्षम नहीं',
        browserNotifStatusUnsupported: 'इस ब्राउज़र/प्रीव्यू में समर्थित नहीं',
        browserNotifEnableBtn: 'ब्राउज़र रिमाइंडर चालू करें',
        browserNotifDisableBtn: 'बंद करें',
        browserNotifTestBtn: 'टेस्ट ब्राउज़र नोटिफिकेशन',
        browserNotifEnabledMsg: 'सक्रिय — बकाया रिमाइंडर अलर्ट भेजेंगे और विषय लॉग करते ही अपने-आप बंद हो जाएँगे।',
        browserNotifDeniedMsg: 'ब्राउज़र सेटिंग्स में नोटिफिकेशन बंद हैं — इन-ऐप रिमाइंडर बैनर सक्रिय रहेंगे।',
        browserNotifUnsupportedMsg: 'इस वातावरण में ब्राउज़र नोटिफिकेशन API उपलब्ध नहीं है — इन-ऐप बैनर आपको सूचित करते रहेंगे।',
        iframeNotice:
          'प्रीव्यू सूचना: एम्बेडेड प्रीव्यू iframe में ब्राउज़र सिस्टम नोटिफिकेशन सीमित होते हैं। यहाँ इन-ऐप बैनर तुरंत सूचित करते हैं, और सामान्य ब्राउज़र टैब (जैसे Vercel, Netlify या GitHub Pages) में पूर्ण ब्राउज़र नोटिफिकेशन काम करते हैं।',
      },
      prefs: {
        title: 'लक्ष्य और कार्यभार सीमा',
        subtitle: 'दैनिक अधिक पढ़ाई की कोमल चेतावनी सीमा बदलें।',
        dailyCapLabel: 'दैनिक चेतावनी सीमा (घंटे/दिन)',
        dailyCapHint: (weeklyHrs) => `समतुल्य साप्ताहिक सीमा: ${weeklyHrs} घंटे/सप्ताह`,
        saveCapBtn: 'सीमा सहेजें',
      },
      data: {
        title: 'बैकअप, एक्सपोर्ट और सेटिंग्स',
        subtitle: 'आपका पूरा डेटा केवल आपके ब्राउज़र में सहेजा जाता है — कोई लॉगिन या सर्वर नहीं।',
        themeLabel: 'थीम',
        languageLabel: 'भाषा',
        exportJson: 'JSON बैकअप एक्सपोर्ट',
        importJson: 'JSON बैकअप इम्पोर्ट',
        exportCsv: 'CSV इतिहास एक्सपोर्ट',
        printSummary: 'सारांश प्रिंट करें',
        loadSample: 'यथार्थवादी डेमो डेटा लोड करें',
        resetAll: 'सभी डेटा रीसेट',
        confirmLoadSample: 'क्या वर्तमान डेटा बदलकर बहु-दिवसीय PCMB डेमो डेटा लोड करें?',
        confirmResetAll: 'क्या सभी सत्र, प्लान, Aim, परीक्षाएँ और रिमाइंडर हटाएँ? हटाने से पहले एक लोकल सेफ्टी बैकअप स्वतः सहेजा जाएगा।',
        localOnlyNote: 'कोई बैकएंड नहीं · कोई API key नहीं · localStorage में स्वतः सहेजा जाता है।',
        dangerZoneTitle: 'डेंजर ज़ोन',
        dangerZoneSubtitle: 'संवेदनशील कार्रवाई। डेटा साफ करने से पहले एक लोकल सेफ्टी बैकअप अपने-आप सहेज लिया जाता है।',
        resetAckLabel: 'मैं समझता/समझती हूँ कि इससे वर्तमान सभी अध्ययन रिकॉर्ड हट जाएँगे।',
        confirmResetBtn: 'रीसेट की पुष्टि करें',
        undoResetBtn: 'रीसेट वापस लें (पिछला डेटा पुनर्स्थापित करें)',
        undoResetMeta: (sessionCount, savedTime) =>
          `अंतिम रीसेट बैकअप · ${sessionCount} सत्र · सहेजा गया: ${savedTime}`,
        undoBannerText: (sessionCount) =>
          `सभी अध्ययन डेटा हटा दिए गए हैं। लोकल सेफ्टी बैकअप सुरक्षित है (${sessionCount} सत्र)।`,
        dismissBanner: 'पुनर्स्थापना सूचना बंद करें',
      },
    },
    toasts: {
      sessionAdded: (subject, mins) => `${subject} के लिए ${mins} मिनट लॉग किए गए।`,
      sessionUpdated: 'अध्ययन सत्र अपडेट हुआ।',
      sessionDeleted: 'अध्ययन सत्र हटाया गया।',
      streamUpdated: (streamName) => `स्ट्रीम ${streamName} में अपडेट की गई।`,
      prefsSaved: 'कार्यभार सीमा सहेजी गई।',
      customSubjectAdded: (name) => `कस्टम विषय "${name}" जोड़ा गया।`,
      customSubjectRemoved: (name) => `कस्टम विषय "${name}" हटाया गया।`,
      subjectAimSaved: 'विषय Aim सहेजा गया।',
      subjectAimUpdated: 'विषय Aim अपडेट हुआ।',
      subjectAimDeleted: 'विषय Aim हटाया गया।',
      topicAimSaved: 'टॉपिक Aim सहेजा गया।',
      topicAimUpdated: 'टॉपिक Aim अपडेट हुआ।',
      topicAimDeleted: 'टॉपिक Aim हटाया गया।',
      timerSent: (mins) => `${mins} मिनट पढ़ाई लॉग में भेजे गए। आत्मविश्वास चुनकर सेव करें।`,
      timerSentRoundedMin: '1 मिनट (एक मिनट से कम होने पर) पढ़ाई लॉग में भेजा गया।',
      timerDone: 'फोकस टाइमर पूरा हुआ!',
      examAdded: 'परीक्षा काउंटडाउन जोड़ा गया।',
      examDeleted: 'परीक्षा हटाई गई।',
      reminderAdded: 'रिमाइंडर सेट किया गया।',
      reminderUpdated: 'रिमाइंडर अपडेट हुआ।',
      reminderSnoozed: 'रिमाइंडर 15 मिनट के लिए स्नूज़ हुआ।',
      reminderDeleted: 'रिमाइंडर हटाया गया।',
      jsonExported: 'JSON बैकअप डाउनलोड हुआ।',
      jsonImported: (count) => `बैकअप इम्पोर्ट हुआ (${count} सत्र लोड)।`,
      jsonImportFailed: 'अमान्य बैकअप फ़ाइल। मौजूदा डेटा सुरक्षित है।',
      csvExported: 'CSV इतिहास डाउनलोड हुआ।',
      sampleLoaded: 'यथार्थवादी बहु-दिवसीय PCMB डेमो डेटा लोड हुआ।',
      dataReset: 'सभी अध्ययन डेटा हटा दिए गए हैं। एक लोकल सेफ्टी बैकअप सहेजा गया है।',
      resetRestored: 'पिछला अध्ययन डेटा पुनर्स्थापित कर दिया गया है।',
      testNotificationSent: 'टेस्ट नोटिफिकेशन भेजा गया!',
      testNotificationBlocked: 'इस प्रीव्यू या ब्राउज़र में नोटिफिकेशन अवरुद्ध हैं — इन-ऐप रिमाइंडर बैनर सक्रिय रहेंगे।',
      browserNotificationsOn: 'ब्राउज़र नोटिफिकेशन चालू किए गए।',
      browserNotificationsOff: 'ब्राउज़र नोटिफिकेशन बंद किए गए।',
      sessionRestored: (subject, mins) => `${subject} (${mins} मिनट) आपके अध्ययन लॉग में पुनर्स्थापित हुआ।`,
      weeklyGoalSaved: (hrs) => `साप्ताहिक लक्ष्य ${hrs} घंटे पर सहेजा गया।`,
      weeklyGoalCleared: 'साप्ताहिक लक्ष्य हटाया गया।',
    },
  },
};
