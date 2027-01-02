import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppLanguage = 'en' | 'pt';

export type TranslationKey =
  | 'app.name'
  | 'nav.profile'
  | 'nav.careerProfile'
  | 'nav.signOut'
  | 'nav.signIn'
  | 'nav.about'
  | 'nav.menuTitle'
  | 'nav.menuDescription'
  | 'language.switchLabel'
  | 'language.english'
  | 'language.portuguese'
  | 'feedback.cardTitle'
  | 'feedback.cardDescription'
  | 'feedback.noAnalysisEyebrow'
  | 'feedback.noAnalysisTitle'
  | 'feedback.noAnalysisDescription'
  | 'feedback.generate'
  | 'feedback.regenerate'
  | 'feedback.legacy'
  | 'feedback.failedEyebrow'
  | 'feedback.failedTitle'
  | 'feedback.unsupportedDocumentTitle'
  | 'feedback.unsupportedDocumentDescription'
  | 'feedback.unreadableDocumentDescription'
  | 'feedback.tryAgain'
  | 'feedback.interruptedEyebrow'
  | 'feedback.interruptedTitle'
  | 'feedback.reload'
  | 'feedback.pendingEyebrow'
  | 'feedback.pendingTitle'
  | 'feedback.pendingDescription'
  | 'feedback.emptyEyebrow'
  | 'feedback.emptyTitle'
  | 'feedback.emptyDescription'
  | 'feedback.timeout'
  | 'feedback.failedDefault'
  | 'feedback.loadError'
  | 'feedback.regenerateError'
  | 'feedback.progressUnavailable'
  | 'feedback.summaryFallback'
  | 'feedback.forVersion'
  | 'feedback.overallAssessment'
  | 'feedback.strengthSignals'
  | 'feedback.gapsToClose'
  | 'feedback.aiFeedback'
  | 'feedback.strengthDescription'
  | 'feedback.gapsDescription'
  | 'feedback.noStrengths'
  | 'feedback.noGaps'
  | 'feedback.processingEyebrow'
  | 'feedback.processingTitle'
  | 'feedback.processingDescription'
  | 'feedback.buildingFeedback'
  | 'feedback.usuallyFinishes'
  | 'feedback.statusQueued'
  | 'feedback.statusAnalyzing'
  | 'feedback.statusReady'
  | 'feedback.statusRetry'
  | 'feedback.statusUnsupported'
  | 'progress.titleFallback'
  | 'progress.titleVersions'
  | 'progress.startsAfterSecond'
  | 'progress.buildingTitle'
  | 'progress.buildingDescription'
  | 'progress.pending'
  | 'progress.unavailable'
  | 'progress.changedTitle'
  | 'progress.status'
  | 'progress.score'
  | 'progress.notScored'
  | 'progress.whatImproved'
  | 'progress.whatImprovedDescription'
  | 'progress.noImprovements'
  | 'progress.stillNeedsWork'
  | 'progress.stillNeedsWorkDescription'
  | 'progress.noUnchanged'
  | 'progress.newIssues'
  | 'progress.newIssuesDescription'
  | 'progress.noNewIssues'
  | 'progress.statusUpdated'
  | 'progress.statusNoMajorChange'
  | 'progress.statusNeedsReview'
  | 'progress.statusUnknown'
  | 'upload.addNewVersion'
  | 'upload.uploadResume'
  | 'upload.addVersionDescription'
  | 'upload.uploadDescription'
  | 'upload.titleOptional'
  | 'upload.titlePlaceholder'
  | 'upload.dropResume'
  | 'upload.browse'
  | 'upload.selectFile'
  | 'upload.pdfLimit'
  | 'upload.uploadingResume'
  | 'upload.uploading'
  | 'upload.addVersion'
  | 'resumes.loadErrorTitle'
  | 'resumes.loadErrorDescription'
  | 'resumes.workflowBadge'
  | 'resumes.title'
  | 'resumes.description'
  | 'resumes.searchPlaceholder'
  | 'resumes.newResume'
  | 'resumes.totalWorkflows'
  | 'resumes.activeWorkflows'
  | 'resumes.newestWorkflow'
  | 'resumes.noneYet'
  | 'resumes.emptyTitle'
  | 'resumes.emptyDescription'
  | 'resumes.emptyAction'
  | 'resumes.emptySecondaryAction'
  | 'resumes.noResultsTitle'
  | 'resumes.noResultsDescription'
  | 'resumes.pinned'
  | 'resumes.pinnedDescription'
  | 'resumes.searchResults'
  | 'resumes.allWorkflows'
  | 'resumes.recentWorkflows'
  | 'resumes.sortedDescription'
  | 'details.back'
  | 'details.untitled'
  | 'details.active'
  | 'details.versions'
  | 'details.previewing'
  | 'details.activeVersion'
  | 'details.createShareLink'
  | 'details.addVersion'
  | 'details.delete'
  | 'details.deleteResumeTitle'
  | 'details.deleteResumeDescription'
  | 'details.deleteError'
  | 'details.shareError'
  | 'details.revokeError'
  | 'details.cancel'
  | 'notFound.message'
  | 'errors.general'
  | 'notFound.home'
  | 'featured.back'
  | 'featured.eyebrow'
  | 'featured.title'
  | 'featured.description'
  | 'featured.open'
  | 'featured.embedTitle'
  | 'profile.loadErrorTitle'
  | 'profile.loadErrorDescription'
  | 'profile.noChangesTitle'
  | 'profile.noChangesDescription'
  | 'profile.updatedTitle'
  | 'profile.updatedDescription'
  | 'profile.saveErrorTitle'
  | 'profile.saveErrorDescription'
  | 'profile.invalidImageTitle'
  | 'profile.invalidImageDescription'
  | 'profile.imageTooLargeTitle'
  | 'profile.imageTooLargeDescription'
  | 'profile.photoUpdatedTitle'
  | 'profile.photoUpdatedDescription'
  | 'profile.photoErrorTitle'
  | 'profile.photoErrorDescription'
  | 'profile.discardedTitle'
  | 'profile.discardedDescription'
  | 'profile.refreshedTitle'
  | 'profile.refreshedDescription'
  | 'profile.deactivatedTitle'
  | 'profile.deactivatedDescription'
  | 'profile.deactivateErrorTitle'
  | 'profile.deactivateErrorDescription'
  | 'profile.deletedTitle'
  | 'profile.deletedDescription'
  | 'profile.deleteErrorTitle'
  | 'profile.deleteErrorDescription'
  | 'profile.noName'
  | 'auth.welcomeBack'
  | 'auth.googleSuccessTitle'
  | 'auth.googleErrorTitle'
  | 'auth.googleErrorDescription'
  | 'auth.googleNoToken'
  | 'auth.loginSuccessTitle'
  | 'auth.loginErrorTitle'
  | 'auth.invalidCredentials'
  | 'auth.emailTaken'
  | 'auth.accountDisabled'
  | 'auth.registerInvalidTitle'
  | 'auth.passwordMismatch'
  | 'auth.passwordTooShort'
  | 'auth.registerSuccessTitle'
  | 'auth.registerSuccessDescription'
  | 'auth.registerErrorTitle'
  | 'auth.registerErrorDescription'
  | 'auth.reactivateSuccessTitle'
  | 'auth.reactivateSuccessDescription'
  | 'auth.reactivateErrorTitle'
  | 'auth.reactivateErrorDescription'
  | 'auth.profileSettings'
  | 'shared.unavailable'
  | 'shared.invalid'
  | 'shared.notFound'
  | 'shared.expired'
  | 'shared.revoked'
  | 'shared.limitReached'
  | 'shared.commentsErrorTitle'
  | 'shared.tryAgain'
  | 'shared.commentAdded'
  | 'shared.viewOnly'
  | 'shared.viewAndComment'
  | 'shared.title'
  | 'shared.openInNewTab'
  | 'shared.comments'
  | 'shared.signInToComment'
  | 'shared.signIn'
  | 'upload.targetedTitle'
  | 'upload.targetedDescription'
  | 'upload.addTargetedVersion'
  | 'upload.invalidTypeTitle'
  | 'upload.invalidTypeDescription'
  | 'upload.tooLargeTitle'
  | 'upload.tooLargeDescription'
  | 'upload.targetedAddedTitle'
  | 'upload.targetedAddedDescription'
  | 'upload.versionAddedTitle'
  | 'upload.versionAddedDescription'
  | 'upload.createdTitle'
  | 'upload.createdDescription'
  | 'upload.errorTitle'
  | 'upload.errorDescription'
  | 'resumes.matchingOne'
  | 'resumes.matchingMany'
  | 'details.loadError'
  | 'details.tryAgain'
  | 'details.linkCreatedTitle'
  | 'details.linkCreatedDescription'
  | 'details.linkRevoked'
  | 'details.resumeDeleted'
  | 'details.selectReviewVersion'
  | 'preview.title'
  | 'preview.version'
  | 'preview.current'
  | 'preview.downloadVersion'
  | 'preview.loading'
  | 'preview.unable'
  | 'preview.selectVersion'
  | 'history.title'
  | 'history.empty'
  | 'history.jump'
  | 'history.currentSuffix'
  | 'history.older'
  | 'history.preview'
  | 'history.download'
  | 'careerNav.label'
  | 'careerNav.build'
  | 'careerNav.profile'
  | 'careerNav.resumes'
  | 'careerNav.confirmedCount'
  | 'careerProfile.filterLabel'
  | 'careerProfile.filterAll'
  | 'careerProfile.sectionEmpty'
  | 'careerProfile.experienceOptional'
  | 'careerResumes.omitted'
  | 'careerResumes.experienceOptional'
  | 'quickBuild.clear'
  | 'quickBuild.undoClear'
  | 'quickBuild.reviewCount'
  | 'quickBuild.previewPendingNote'
  | 'careerInterview.factsTitle'
  | 'careerInterview.factKnown'
  | 'careerInterview.factMissing'
  | 'careerInterview.voiceReviewHint'
  | 'careerProfile.title'
  | 'careerProfile.description'
  | 'careerProfile.emptyTitle'
  | 'careerProfile.emptyDescription'
  | 'careerProfile.startInterview'
  | 'careerProfile.uploadCv'
  | 'careerProfile.importConflictTitle'
  | 'careerProfile.importConflictDescription'
  | 'careerProfile.importUnreadableTitle'
  | 'careerProfile.importUnreadableDescription'
  | 'careerProfile.importErrorTitle'
  | 'careerProfile.importErrorDescription'
  | 'careerProfile.loadErrorTitle'
  | 'careerProfile.loadErrorDescription'
  | 'careerProfile.present'
  | 'careerProfile.untitledExperience'
  | 'careerProfile.edited'
  | 'careerProfile.saving'
  | 'careerProfile.editErrorTitle'
  | 'careerProfile.editErrorDescription'
  | 'careerProfile.deleteExperienceTitle'
  | 'careerProfile.deleteExperienceDescription'
  | 'careerProfile.deleteErrorTitle'
  | 'careerProfile.deleteErrorDescription'
  | 'careerProfile.deleting'
  | 'careerProfile.workExperience'
  | 'careerProfile.addExperience'
  | 'careerProfile.sectionEducation'
  | 'careerProfile.sectionEducationExample'
  | 'careerProfile.sectionTraining'
  | 'careerProfile.sectionTrainingExample'
  | 'careerProfile.sectionLanguages'
  | 'careerProfile.sectionLanguagesExample'
  | 'careerProfile.sectionSkills'
  | 'careerProfile.sectionSkillsExample'
  | 'careerProfile.saveEntry'
  | 'careerProfile.addEntry'
  | 'careerProfile.addEntryTo'
  | 'careerProfile.newEntry'
  | 'careerProfile.editEntry'
  | 'careerProfile.deleteEntry'
  | 'careerProfile.entryExists'
  | 'careerProfile.addEntryErrorTitle'
  | 'careerProfile.deleteEntryTitle'
  | 'careerProfile.deleteEntryDescription'
  | 'careerProfile.deleteEntryErrorTitle'
  | 'careerProfile.pasteText'
  | 'careerProfile.summary'
  | 'careerProfile.summaryEmpty'
  | 'careerProfile.summaryAdd'
  | 'careerProfile.summaryEdit'
  | 'careerProfile.summaryHint'
  | 'careerProfile.summaryCount'
  | 'careerResumes.title'
  | 'careerResumes.description'
  | 'careerResumes.emptyTitle'
  | 'careerResumes.emptyDescription'
  | 'careerResumes.createTitle'
  | 'careerResumes.createDescription'
  | 'careerResumes.nameMissing'
  | 'careerResumes.addName'
  | 'careerResumes.create'
  | 'careerResumes.createAgain'
  | 'careerResumes.creating'
  | 'careerResumes.creatingHint'
  | 'careerResumes.doneTitle'
  | 'careerResumes.doneDescription'
  | 'careerResumes.createdOn'
  | 'careerResumes.open'
  | 'careerResumes.download'
  | 'careerResumes.downloadError'
  | 'careerResumes.outdatedTitle'
  | 'careerResumes.outdatedDescription'
  | 'careerResumes.failed'
  | 'careerResumes.unreachable'
  | 'careerResumes.checkAgain'
  | 'careerResumes.errorUnavailable'
  | 'careerResumes.errorReadOnly'
  | 'careerResumes.errorEmpty'
  | 'careerResumes.previewNote'
  | 'quickBuild.pageTitle'
  | 'quickBuild.pageDescription'
  | 'quickBuild.modeLabel'
  | 'quickBuild.modeQuick'
  | 'quickBuild.modeQuickHint'
  | 'quickBuild.modeGuided'
  | 'quickBuild.modeGuidedHint'
  | 'quickBuild.pasteTitle'
  | 'quickBuild.pasteDescription'
  | 'quickBuild.pasteLabel'
  | 'quickBuild.tooLong'
  | 'quickBuild.read'
  | 'quickBuild.reading'
  | 'quickBuild.stillReading'
  | 'quickBuild.reviewTitle'
  | 'quickBuild.reviewDescription'
  | 'quickBuild.job'
  | 'quickBuild.remove'
  | 'quickBuild.removeJob'
  | 'quickBuild.sectionLabel'
  | 'quickBuild.confirm'
  | 'quickBuild.editText'
  | 'quickBuild.textIsPortuguese'
  | 'quickBuild.textIsEnglish'
  | 'quickBuild.switchLanguage'
  | 'quickBuild.keepLanguage'
  | 'quickBuild.emptyTitle'
  | 'quickBuild.emptyDescription'
  | 'quickBuild.addByHand'
  | 'quickBuild.doneTitle'
  | 'quickBuild.doneSaved'
  | 'quickBuild.doneSkipped'
  | 'quickBuild.doneAlready'
  | 'quickBuild.pasteMore'
  | 'quickBuild.previewNote'
  | 'quickBuild.fieldRequired'
  | 'quickBuild.fieldTooLong'
  | 'quickBuild.fieldStartDate'
  | 'quickBuild.fieldEndDate'
  | 'quickBuild.fieldDateOrder'
  | 'quickBuild.fieldDateRange'
  | 'quickBuild.errorFields'
  | 'quickBuild.errorInProgress'
  | 'quickBuild.errorNotFound'
  | 'quickBuild.errorInvalid'
  | 'quickBuild.errorUnavailable'
  | 'careerTopic.label'
  | 'careerTopic.hint'
  | 'careerTopic.openingEducation'
  | 'careerTopic.openingTraining'
  | 'careerTopic.openingLanguages'
  | 'careerTopic.openingSkills'
  | 'careerTopic.addEducation'
  | 'careerTopic.addTraining'
  | 'careerTopic.addLanguages'
  | 'careerTopic.addSkills'
  | 'careerTopic.fieldQualification'
  | 'careerTopic.fieldCourse'
  | 'careerTopic.fieldInstitution'
  | 'careerTopic.fieldProvider'
  | 'careerTopic.fieldPeriod'
  | 'careerTopic.factsTitle'
  | 'careerTopic.noneGiven'
  | 'careerTopic.answerPlaceholder'
  | 'careerTopic.skip'
  | 'careerTopic.chooseAnother'
  | 'careerTopic.nothingNew'
  | 'careerTopic.cancelDescription'
  | 'careerTopic.unavailableTitle'
  | 'careerTopic.unavailableDescription'
  | 'careerTopic.proposalDescription'
  | 'careerTopic.savedAs'
  | 'careerTopic.editLineHint'
  | 'careerTopic.editLinesHint'
  | 'careerTopic.tooMany'
  | 'careerTopic.addByInterview'
  | 'careerTopic.addByInterviewTo'
  | 'careerInterview.title'
  | 'careerInterview.opening'
  | 'careerInterview.openingNext'
  | 'careerInterview.startNew'
  | 'careerInterview.agentTyping'
  | 'careerInterview.listen'
  | 'careerInterview.stopListening'
  | 'careerInterview.listenError'
  | 'careerInterview.progressFacts'
  | 'careerInterview.tabChat'
  | 'careerInterview.tabPreview'
  | 'careerInterview.previewTitle'
  | 'careerInterview.previewUpdated'
  | 'careerInterview.previewEmpty'
  | 'careerInterview.previewPending'
  | 'careerInterview.previewNote'
  | 'careerInterview.previewEdit'
  | 'careerInterview.sendPlaceholder'
  | 'careerInterview.send'
  | 'careerInterview.sending'
  | 'careerInterview.retry'
  | 'careerInterview.startErrorTitle'
  | 'careerInterview.startErrorDescription'
  | 'careerInterview.agentUnavailableTitle'
  | 'careerInterview.agentUnavailableDescription'
  | 'careerInterview.versionConflictTitle'
  | 'careerInterview.versionConflictDescription'
  | 'careerInterview.sessionErrorTitle'
  | 'careerInterview.sessionErrorDescription'
  | 'careerInterview.sessionExpiredTitle'
  | 'careerInterview.sessionExpiredDescription'
  | 'careerInterview.cancel'
  | 'careerInterview.cancelTitle'
  | 'careerInterview.cancelDescription'
  | 'careerInterview.cancelConfirm'
  | 'careerInterview.keepGoing'
  | 'careerInterview.proposalTitle'
  | 'careerInterview.proposalDescription'
  | 'careerInterview.accept'
  | 'careerInterview.edit'
  | 'careerInterview.reject'
  | 'careerInterview.saveEdited'
  | 'careerInterview.confirming'
  | 'careerInterview.editHint'
  | 'careerInterview.factNotProvided'
  | 'careerInterview.fieldEmployer'
  | 'careerInterview.fieldJobTitle'
  | 'careerInterview.fieldStartDate'
  | 'careerInterview.fieldEndDate'
  | 'careerInterview.fieldResponsibilities'
  | 'careerInterview.progressConfirmed'
  | 'careerInterview.statusNotStarted'
  | 'careerInterview.statusInProgress'
  | 'careerInterview.statusAwaitingConfirmation'
  | 'careerInterview.statusCompleted'
  | 'careerInterview.statusCancelled'
  | 'careerInterview.completedNotice'
  | 'careerInterview.cancelledNotice'
  | 'careerInterview.viewProfile'
  | 'careerInterview.agentLabel'
  | 'careerInterview.youLabel'
  | 'careerInterview.voiceMic'
  | 'careerInterview.voiceStopRecording'
  | 'careerInterview.voiceRecording'
  | 'careerInterview.voiceLiveTranscribing'
  | 'careerInterview.voiceTranscribing'
  | 'careerInterview.voiceUnavailableUnsupported'
  | 'careerInterview.voiceUnavailableDenied'
  | 'careerInterview.voiceRepeatTitle'
  | 'careerInterview.voiceRepeatDescription'
  | 'careerInterview.voiceInputErrorTitle'
  | 'careerInterview.voiceInputErrorDescription';

const translations: Record<AppLanguage, Record<TranslationKey, string>> = {
  en: {
    'app.name': 'Resume Feedback',
    'nav.profile': 'Profile',
    'nav.careerProfile': 'Career Profile',
    'nav.signOut': 'Sign out',
    'nav.signIn': 'Sign in',
    'nav.about': 'About',
    'nav.menuTitle': 'Navigation menu',
    'nav.menuDescription': 'Primary navigation links and account actions.',
    'language.switchLabel': 'Language',
    'language.english': 'English',
    'language.portuguese': 'Portuguese',
    'feedback.cardTitle': 'AI Review',
    'feedback.cardDescription': 'Review for the selected resume version, including version-to-version progress when available.',
    'feedback.noAnalysisEyebrow': 'No analysis yet',
    'feedback.noAnalysisTitle': 'Generate a recruiter-style review',
    'feedback.noAnalysisDescription': 'Create an executive summary, highlight what already works, and surface the highest-leverage gaps.',
    'feedback.generate': 'Generate Feedback',
    'feedback.regenerate': 'Regenerate',
    'feedback.legacy': 'This review uses an older feedback format. Regenerate to get the latest review.',
    'feedback.failedEyebrow': 'Review Failed',
    'feedback.failedTitle': 'The feedback run did not complete',
    'feedback.unsupportedDocumentTitle': 'This file is not a resume',
    'feedback.unsupportedDocumentDescription': 'This PDF looks like a book, article, or long document, so AI feedback was not generated. Please upload a resume/CV PDF instead.',
    'feedback.unreadableDocumentDescription': 'We could not read enough text from this PDF to generate feedback. Please upload a text-based resume/CV PDF.',
    'feedback.tryAgain': 'Try Again',
    'feedback.interruptedEyebrow': 'Review Interrupted',
    'feedback.interruptedTitle': 'The latest feedback could not be loaded',
    'feedback.reload': 'Reload Review',
    'feedback.pendingEyebrow': 'AI Review Pending',
    'feedback.pendingTitle': 'AI review is still being generated',
    'feedback.pendingDescription': 'The job has completed, but the latest review document is not available yet. Try refreshing in a moment.',
    'feedback.emptyEyebrow': 'No Feedback',
    'feedback.emptyTitle': 'The review completed without displayable content',
    'feedback.emptyDescription': 'Regenerate the analysis to request a fresh recruiter-style pass on this version.',
    'feedback.timeout': 'The AI review timed out. Try regenerating the review.',
    'feedback.failedDefault': 'The AI review failed.',
    'feedback.loadError': 'Unable to load AI feedback.',
    'feedback.regenerateError': 'Unable to regenerate AI feedback.',
    'feedback.progressUnavailable': 'Progress comparison is not available right now.',
    'feedback.summaryFallback': 'No AI summary is available for this version.',
    'feedback.forVersion': 'Feedback for v{version}',
    'feedback.overallAssessment': 'Overall Assessment',
    'feedback.strengthSignals': 'Strength Signals',
    'feedback.gapsToClose': 'Gaps to Close',
    'feedback.aiFeedback': 'AI Feedback',
    'feedback.strengthDescription': 'These are the parts already helping the current version read clearly and credibly.',
    'feedback.gapsDescription': 'Treat these as the highest-leverage changes for the current version.',
    'feedback.noStrengths': 'No strength signals were returned.',
    'feedback.noGaps': 'No gaps were returned.',
    'feedback.processingEyebrow': 'In Progress',
    'feedback.processingTitle': 'Reviewing this resume like a recruiter would',
    'feedback.processingDescription': 'The model is evaluating positioning, evidence quality, skills coverage, and whether the resume reads at the level it is aiming for.',
    'feedback.buildingFeedback': 'Building feedback',
    'feedback.usuallyFinishes': 'Usually finishes in a few seconds.',
    'feedback.statusQueued': 'Queued',
    'feedback.statusAnalyzing': 'Analyzing',
    'feedback.statusReady': 'Ready',
    'feedback.statusRetry': 'Needs retry',
    'feedback.statusUnsupported': 'Unsupported file',
    'progress.titleVersions': 'Progress from v{from} to v{to}',
    'progress.titleFallback': 'Progress Since Previous Version',
    'progress.startsAfterSecond': 'Progress comparison starts after you upload a second version.',
    'progress.buildingTitle': 'Building version-to-version comparison',
    'progress.buildingDescription': 'The AI review is still processing. Progress insights will appear once this version finishes analysis.',
    'progress.pending': 'Pending',
    'progress.unavailable': 'Progress comparison is not available yet for this version.',
    'progress.changedTitle': 'How this version changed compared with the previous resume',
    'progress.status': 'Status',
    'progress.score': 'Score',
    'progress.notScored': 'Not scored',
    'progress.whatImproved': 'What improved',
    'progress.whatImprovedDescription': 'Signals that got stronger in this version.',
    'progress.noImprovements': 'No improvements detected for this comparison.',
    'progress.stillNeedsWork': 'Still needs work',
    'progress.stillNeedsWorkDescription': 'Issues that remain unresolved from the previous version.',
    'progress.noUnchanged': 'No items in this category for the current comparison.',
    'progress.newIssues': 'New issues',
    'progress.newIssuesDescription': 'Problems introduced or made more visible in this version.',
    'progress.noNewIssues': 'No items in this category for the current comparison.',
    'progress.statusUpdated': 'Updated',
    'progress.statusNoMajorChange': 'No major change',
    'progress.statusNeedsReview': 'Needs review',
    'progress.statusUnknown': 'Unknown',
    'upload.addNewVersion': 'Add New Version',
    'upload.uploadResume': 'Upload Resume',
    'upload.addVersionDescription': 'Add a new version to an existing resume',
    'upload.uploadDescription': 'Upload your resume and receive AI feedback in minutes',
    'upload.titleOptional': 'Title (optional)',
    'upload.titlePlaceholder': 'Example: Customer Service Resume',
    'upload.dropResume': 'Drag and drop your resume here',
    'upload.browse': 'or click to browse',
    'upload.selectFile': 'Select File',
    'upload.pdfLimit': 'PDF | Max 10MB',
    'upload.uploadingResume': 'Uploading resume...',
    'upload.uploading': 'Uploading...',
    'upload.addVersion': 'Add Version',
    'resumes.loadErrorTitle': 'Unable to load resumes',
    'resumes.loadErrorDescription': 'Please try again.',
    'resumes.workflowBadge': 'Resume workflows',
    'resumes.title': 'My Resume Workflow',
    'resumes.description': 'Reopen active drafts, add new versions, and keep important review workflows pinned for quick access.',
    'resumes.searchPlaceholder': 'Search workflows',
    'resumes.newResume': 'New Resume',
    'resumes.totalWorkflows': 'Total workflows',
    'resumes.activeWorkflows': 'Active workflows',
    'resumes.newestWorkflow': 'Newest workflow',
    'resumes.noneYet': 'None yet',
    'resumes.emptyTitle': 'You do not have any resume workflows yet',
    'resumes.emptyDescription':
      'Upload your first resume to start a version-aware feedback workflow, or build a career profile if you do not have a resume yet.',
    'resumes.emptyAction': 'Upload Resume',
    'resumes.emptySecondaryAction': 'Build your career profile',
    'resumes.noResultsTitle': 'No resume workflows found',
    'resumes.noResultsDescription': 'Try searching with a different title.',
    'resumes.pinned': 'Pinned',
    'resumes.pinnedDescription': 'High-priority workflows stay at the top of your dashboard.',
    'resumes.searchResults': 'Search Results',
    'resumes.allWorkflows': 'All Workflows',
    'resumes.recentWorkflows': 'Recent Workflows',
    'resumes.sortedDescription': 'Sorted by pinned status first, then newest created date.',
    'details.back': 'Back to workflows',
    'details.untitled': 'Untitled resume',
    'details.active': 'active',
    'details.versions': 'versions',
    'details.previewing': 'Previewing',
    'details.activeVersion': 'active version',
    'details.createShareLink': 'Create Share Link',
    'details.addVersion': 'Add Version',
    'details.delete': 'Delete',
    'details.deleteResumeTitle': 'Delete resume?',
    'details.deleteResumeDescription': 'This action cannot be undone. All versions will be removed.',
    'details.deleteError': 'Unable to delete resume',
    'details.shareError': 'Unable to create share link',
    'details.revokeError': 'Unable to revoke link',
    'details.cancel': 'Cancel',
    'notFound.message': 'Oops! Page not found',
    'errors.general': 'Something went wrong. Please try again.',
    'notFound.home': 'Return to Home',
    'featured.back': 'Back to About',
    'featured.eyebrow': 'Featured Project',
    'featured.title': 'LinkedIn post about the Handshake AI Showcase feature',
    'featured.description': 'This post shares the project recognition in the Handshake AI Showcase and explains the product direction behind version-aware AI resume feedback.',
    'featured.open': 'Open on LinkedIn',
    'featured.embedTitle': 'LinkedIn post embed',
    'profile.loadErrorTitle': 'Unable to load profile',
    'profile.loadErrorDescription': 'We could not load your profile data.',
    'profile.noChangesTitle': 'No changes',
    'profile.noChangesDescription': 'No fields were modified.',
    'profile.updatedTitle': 'Profile updated',
    'profile.updatedDescription': 'Your information has been saved.',
    'profile.saveErrorTitle': 'Unable to save profile',
    'profile.saveErrorDescription': 'We could not update your profile.',
    'profile.invalidImageTitle': 'Invalid file format',
    'profile.invalidImageDescription': 'Use PNG, JPG, JPEG, or WEBP.',
    'profile.imageTooLargeTitle': 'File too large',
    'profile.imageTooLargeDescription': 'The maximum allowed size is 2MB.',
    'profile.photoUpdatedTitle': 'Avatar updated',
    'profile.photoUpdatedDescription': 'Your profile image was uploaded successfully.',
    'profile.photoErrorTitle': 'Upload failed',
    'profile.photoErrorDescription': 'We could not upload the image.',
    'profile.discardedTitle': 'Changes discarded',
    'profile.discardedDescription': 'Fields were reset to the last saved state.',
    'profile.refreshedTitle': 'Profile refreshed',
    'profile.refreshedDescription': 'Data reloaded from the server.',
    'profile.deactivatedTitle': 'Account deactivated',
    'profile.deactivatedDescription': 'Your account was deactivated. You can reactivate it later from the login page.',
    'profile.deactivateErrorTitle': 'Unable to deactivate account',
    'profile.deactivateErrorDescription': 'We could not deactivate your account.',
    'profile.deletedTitle': 'Account deleted',
    'profile.deletedDescription': 'Your account was permanently deleted.',
    'profile.deleteErrorTitle': 'Unable to delete account',
    'profile.deleteErrorDescription': 'We could not delete your account.',
    'profile.noName': 'No name set',
    'auth.welcomeBack': 'Welcome back.',
    'auth.googleSuccessTitle': 'Signed in with Google',
    'auth.googleErrorTitle': 'Google sign-in failed',
    'auth.googleErrorDescription': 'Unable to authenticate with Google.',
    'auth.googleNoToken': 'No authentication token was received from Google.',
    'auth.loginSuccessTitle': 'Signed in',
    'auth.loginErrorTitle': 'Login failed',
    'auth.invalidCredentials': 'Invalid credentials.',
    'auth.emailTaken': 'An account with this email already exists.',
    'auth.accountDisabled': 'This account is deactivated. You can reactivate it.',
    'auth.registerInvalidTitle': 'Registration error',
    'auth.passwordMismatch': 'Passwords do not match.',
    'auth.passwordTooShort': 'Password must be at least {min} characters long.',
    'auth.registerSuccessTitle': 'Account created',
    'auth.registerSuccessDescription': 'You have been signed in automatically.',
    'auth.registerErrorTitle': 'Registration failed',
    'auth.registerErrorDescription': 'Unable to create your account.',
    'auth.reactivateSuccessTitle': 'Account reactivated',
    'auth.reactivateSuccessDescription': 'Your account has been successfully reactivated.',
    'auth.reactivateErrorTitle': 'Reactivation failed',
    'auth.reactivateErrorDescription': 'Unable to reactivate your account.',
    'auth.profileSettings': 'Profile settings',
    'shared.unavailable': 'Link unavailable',
    'shared.invalid': 'This share link is no longer valid.',
    'shared.notFound': 'This share link was not found.',
    'shared.expired': 'This share link has expired.',
    'shared.revoked': 'This share link has been revoked.',
    'shared.limitReached': 'This share link reached its usage limit.',
    'shared.commentsErrorTitle': 'Unable to load comments',
    'shared.tryAgain': 'Please try again.',
    'shared.commentAdded': 'Comment added!',
    'shared.viewOnly': 'View only',
    'shared.viewAndComment': 'View + comments',
    'shared.title': 'Shared Resume',
    'shared.openInNewTab': 'Open in New Tab',
    'shared.comments': 'Comments',
    'shared.signInToComment': 'Sign in to view and add comments.',
    'shared.signIn': 'Sign in',
    'upload.targetedTitle': 'Upload targeted version',
    'upload.targetedDescription': 'Add a new resume version and link it to the selected target opportunity.',
    'upload.addTargetedVersion': 'Add targeted version',
    'upload.invalidTypeTitle': 'Invalid file type',
    'upload.invalidTypeDescription': 'Only PDF files are supported.',
    'upload.tooLargeTitle': 'File too large',
    'upload.tooLargeDescription': 'The maximum file size is 10MB.',
    'upload.targetedAddedTitle': 'Targeted version added',
    'upload.targetedAddedDescription': 'The new version was linked to the target opportunity.',
    'upload.versionAddedTitle': 'New version added',
    'upload.versionAddedDescription': 'The new version was added successfully.',
    'upload.createdTitle': 'Resume created',
    'upload.createdDescription': 'Your resume was uploaded successfully.',
    'upload.errorTitle': 'Unable to upload resume',
    'upload.errorDescription': 'Please try again.',
    'resumes.matchingOne': '1 matching workflow',
    'resumes.matchingMany': '{count} matching workflows',
    'details.loadError': 'Unable to load resume',
    'details.tryAgain': 'Please try again.',
    'details.linkCreatedTitle': 'Link created and copied',
    'details.linkCreatedDescription': 'The share link was copied to your clipboard.',
    'details.linkRevoked': 'Link revoked',
    'details.resumeDeleted': 'Resume deleted',
    'details.selectReviewVersion': 'Select a version to review AI feedback.',
    'preview.title': 'Resume Preview',
    'preview.version': 'Version',
    'preview.current': 'Current',
    'preview.downloadVersion': 'Download Version',
    'preview.loading': 'Loading PDF preview...',
    'preview.unable': 'Unable to load the PDF.',
    'preview.selectVersion': 'Select a version to preview its resume file.',
    'history.title': 'Version History',
    'history.empty': 'No versions available.',
    'history.jump': 'Jump to version',
    'history.currentSuffix': 'Current',
    'history.older': 'Older versions',
    'history.preview': 'Preview',
    'history.download': 'Download',
    'careerNav.label': 'Career pages',
    'careerNav.build': 'Build profile',
    'careerNav.profile': 'Career Profile',
    'careerNav.resumes': 'Resumes',
    'careerNav.confirmedCount': '{count} confirmed on your profile',
    'careerProfile.filterLabel': 'Show one section',
    'careerProfile.filterAll': 'All',
    'careerProfile.sectionEmpty': 'Nothing here yet.',
    'careerProfile.experienceOptional': 'No work experience? Education, training, languages or skills are enough to create a resume.',
    'careerResumes.omitted': 'Left out of the PDF because they are empty: {sections}.',
    'careerResumes.experienceOptional': 'You can create a resume without work experience.',
    'quickBuild.clear': 'Clear text',
    'quickBuild.undoClear': 'Undo clear',
    'quickBuild.reviewCount': '{count} to review',
    'quickBuild.previewPendingNote': 'What is dashed joins your profile only when you confirm it.',
    'careerInterview.factsTitle': 'What we know about this job',
    'careerInterview.factKnown': '(collected)',
    'careerInterview.factMissing': '(still to ask)',
    'careerInterview.voiceReviewHint': 'What you say is written here for you to check. Nothing is sent until you press Send.',
    'careerProfile.title': 'Career Profile',
    'careerProfile.description': 'Your confirmed work history, education, training, languages, and skills.',
    'careerProfile.emptyTitle': 'No confirmed experience yet',
    'careerProfile.emptyDescription': 'Upload a CV to build your profile from it, or complete a career interview to add confirmed work experience to your profile.',
    'careerProfile.startInterview': 'Start interview',
    'careerProfile.uploadCv': 'Upload a CV',
    'careerProfile.importConflictTitle': 'Finish or cancel your open interview first',
    'careerProfile.importConflictDescription':
      'There is already an open career interview. Finish or cancel it before building your profile from a CV.',
    'careerProfile.importUnreadableTitle': 'This CV could not be read',
    'careerProfile.importUnreadableDescription':
      'The CV text could not be read, or it is missing information the profile needs. Try the career interview instead.',
    'careerProfile.importErrorTitle': 'Unable to build your profile from this CV',
    'careerProfile.importErrorDescription': 'Please try again.',
    'careerProfile.loadErrorTitle': 'Unable to load career profile',
    'careerProfile.loadErrorDescription': 'Please try again.',
    'careerProfile.present': 'Present',
    'careerProfile.untitledExperience': 'Untitled experience',
    'careerProfile.edited': 'Edited',
    'careerProfile.saving': 'Saving...',
    'careerProfile.editErrorTitle': 'Unable to save changes',
    'careerProfile.editErrorDescription': 'Please try again.',
    'careerProfile.deleteExperienceTitle': 'Delete this experience?',
    'careerProfile.deleteExperienceDescription':
      'This action cannot be undone. The experience will be removed from your profile.',
    'careerProfile.deleteErrorTitle': 'Unable to delete experience',
    'careerProfile.deleteErrorDescription': 'Please try again.',
    'careerProfile.deleting': 'Deleting...',
    'careerProfile.workExperience': 'Work experience',
    'careerProfile.addExperience': 'Add another experience',
    'careerProfile.sectionEducation': 'Education',
    'careerProfile.sectionEducationExample': 'e.g. BSc in Computing, University of Porto, 2020',
    'careerProfile.sectionTraining': 'Professional Training',
    'careerProfile.sectionTrainingExample': 'e.g. Project management certificate, 2023',
    'careerProfile.sectionLanguages': 'Languages',
    'careerProfile.sectionLanguagesExample': 'e.g. English, fluent',
    'careerProfile.sectionSkills': 'Skills',
    'careerProfile.sectionSkillsExample': 'e.g. Data analysis',
    'careerProfile.saveEntry': 'Save',
    'careerProfile.addEntry': 'Add',
    'careerProfile.addEntryTo': 'Add to {section}',
    'careerProfile.newEntry': 'New entry: {section}',
    'careerProfile.editEntry': 'Edit: {entry}',
    'careerProfile.deleteEntry': 'Delete: {entry}',
    'careerProfile.entryExists': 'This entry is already in your profile',
    'careerProfile.addEntryErrorTitle': 'Unable to add entry',
    'careerProfile.deleteEntryTitle': 'Delete this entry?',
    'careerProfile.deleteEntryDescription': '"{entry}" will be removed from your profile. This cannot be undone.',
    'careerProfile.deleteEntryErrorTitle': 'Unable to delete entry',
    'careerProfile.pasteText': 'Paste CV text',
    'careerProfile.summary': 'Professional Summary',
    'careerProfile.summaryEmpty': 'A few sentences about you, shown at the top of your resume. Optional.',
    'careerProfile.summaryAdd': 'Write summary',
    'careerProfile.summaryEdit': 'Edit summary',
    'careerProfile.summaryHint': 'To remove the summary, clear the text and save.',
    'careerProfile.summaryCount': '{count} of {max} characters',
    'careerResumes.title': 'Create your resume',
    'careerResumes.description': 'Turn your confirmed career profile into a PDF.',
    'careerResumes.emptyTitle': 'Your career profile is still empty',
    'careerResumes.emptyDescription':
      'Add a job, or your education, languages or skills. Then you can create your resume here.',
    'careerResumes.createTitle': 'PDF resume',
    'careerResumes.createDescription':
      'The headings and dates are in English. The rest stays as you confirmed it.',
    'careerResumes.nameMissing':
      'Your account has no name yet, so the PDF will use the first part of your email.',
    'careerResumes.addName': 'Add your name',
    'careerResumes.create': 'Create PDF',
    'careerResumes.createAgain': 'Create a new version',
    'careerResumes.creating': 'Creating your PDF...',
    'careerResumes.creatingHint':
      'This usually takes less than a minute. You can leave this page: the PDF will be with your other resumes.',
    'careerResumes.doneTitle': 'Your PDF is ready',
    'careerResumes.doneDescription':
      'It is saved with your resumes, and feedback on it starts on its own.',
    'careerResumes.createdOn': 'Created on {date}',
    'careerResumes.open': 'Open',
    'careerResumes.download': 'Download',
    'careerResumes.downloadError': 'Unable to download the PDF. Please try again.',
    'careerResumes.outdatedTitle': 'Your profile has changed',
    'careerResumes.outdatedDescription':
      'Your last PDF does not have these changes. Create a new version to include them.',
    'careerResumes.failed':
      'The PDF could not be created. Your profile has not changed, so you can try again.',
    'careerResumes.unreachable': 'We could not check your PDF. It may still be on its way.',
    'careerResumes.checkAgain': 'Check again',
    'careerResumes.errorUnavailable': 'That did not work. Please try again in a moment.',
    'careerResumes.errorReadOnly':
      'This account cannot create resumes. Create your own account to do this.',
    'careerResumes.errorEmpty': 'Your career profile is empty. Add something to it first.',
    'careerResumes.previewNote':
      'The PDF also shows your email and phone number from your account, and its layout is slightly different.',
    'quickBuild.pageTitle': 'Build your career profile',
    'quickBuild.pageDescription': 'Choose how to start. Nothing joins your profile until you confirm it.',
    'quickBuild.modeLabel': 'How to build your profile',
    'quickBuild.modeQuick': 'Quick Build',
    'quickBuild.modeQuickHint': 'Paste what you have and review what we find.',
    'quickBuild.modeGuided': 'Guided interview',
    'quickBuild.modeGuidedHint': 'Answer questions about one topic at a time.',
    'quickBuild.pasteTitle': 'Start with what you already have',
    'quickBuild.pasteDescription': 'Paste the text of your CV or any notes about your career. You review everything before it is saved.',
    'quickBuild.pasteLabel': 'Paste your career text here',
    'quickBuild.tooLong': 'This text is too long.',
    'quickBuild.read': 'Read my text',
    'quickBuild.reading': 'Reading your text...',
    'quickBuild.stillReading': 'Still reading. Long texts can take up to a minute.',
    'quickBuild.reviewTitle': 'Review what we found',
    'quickBuild.reviewDescription': 'Correct or remove anything. Every job needs all five fields.',
    'quickBuild.job': 'Job {number}',
    'quickBuild.remove': 'Remove',
    'quickBuild.removeJob': 'Remove: {job}',
    'quickBuild.sectionLabel': '{section} (one per line)',
    'quickBuild.confirm': 'Confirm and save',
    'quickBuild.editText': 'Back to my text',
    'quickBuild.textIsPortuguese': 'Your text is in Portuguese. Switch to Portuguese?',
    'quickBuild.textIsEnglish': 'Your text is in English. Switch to English?',
    'quickBuild.switchLanguage': 'Switch',
    'quickBuild.keepLanguage': 'Keep as is',
    'quickBuild.emptyTitle': 'We found no jobs or skills to add',
    'quickBuild.emptyDescription': 'A general description of your profile is not enough. Include at least one job with the employer, title, and dates, or a list of your education, languages, or skills. The guided interview can also help you with this.',
    'quickBuild.addByHand': 'Add skills myself',
    'quickBuild.doneTitle': 'Saved to your profile',
    'quickBuild.doneSaved': 'Items added: {count}.',
    'quickBuild.doneSkipped': 'Already on your profile and skipped: {count}.',
    'quickBuild.doneAlready': 'This text was already saved earlier. Make any changes on your Career Profile.',
    'quickBuild.pasteMore': 'Paste another text',
    'quickBuild.previewNote': 'The preview shows what is already on your profile.',
    'quickBuild.fieldRequired': 'Fill in this field.',
    'quickBuild.fieldTooLong': 'This text is too long. The limit is 1024 characters.',
    'quickBuild.fieldStartDate': 'Use a month and year, such as March 2022.',
    'quickBuild.fieldEndDate': 'Use a month and year, such as March 2022, or "present".',
    'quickBuild.fieldDateOrder': 'The end date is before the start date.',
    'quickBuild.fieldDateRange': 'Check the year.',
    'quickBuild.errorFields': 'Some fields need fixing before this can be saved.',
    'quickBuild.errorInProgress': 'Your text is still being read. Try again in a moment.',
    'quickBuild.errorNotFound': 'This review is no longer available. Go back to your text and read it again.',
    'quickBuild.errorInvalid': 'This text could not be used. Check it and try again.',
    'quickBuild.errorUnavailable': 'That did not work. Your text is still here, so try again in a moment.',
    'careerTopic.label': 'What would you like to talk about?',
    'careerTopic.hint':
      'Each topic is its own interview. You can switch and come back to an unfinished one.',
    'careerTopic.openingEducation': 'Which qualification or degree would you like to add?',
    'careerTopic.openingTraining': 'Which course, training or certificate would you like to add?',
    'careerTopic.openingLanguages':
      'Which languages do you speak, and how well do you speak each one?',
    'careerTopic.openingSkills':
      'Which skills would you like to add? For example, tools you use or things you know how to do.',
    'careerTopic.addEducation': 'Add another qualification',
    'careerTopic.addTraining': 'Add another course',
    'careerTopic.addLanguages': 'Add more languages',
    'careerTopic.addSkills': 'Add more skills',
    'careerTopic.fieldQualification': 'Qualification',
    'careerTopic.fieldCourse': 'Course',
    'careerTopic.fieldInstitution': 'Institution',
    'careerTopic.fieldProvider': 'Provider',
    'careerTopic.fieldPeriod': 'When',
    'careerTopic.factsTitle': 'What we know so far',
    'careerTopic.noneGiven': 'none given',
    'careerTopic.answerPlaceholder': 'Write your answer...',
    'careerTopic.skip': 'I have nothing to add here',
    'careerTopic.chooseAnother': 'You can also choose another topic above.',
    'careerTopic.nothingNew':
      'Everything you confirmed was already on your profile, so nothing was added.',
    'careerTopic.cancelDescription':
      'What is already on your profile stays there. This unfinished conversation is discarded. Interviews on other topics are not affected.',
    'careerTopic.unavailableTitle': 'This topic is not available yet',
    'careerTopic.unavailableDescription': 'Please try again later, or choose another topic above.',
    'careerTopic.proposalDescription': 'Check it before it joins your profile.',
    'careerTopic.savedAs': 'What will be saved:',
    'careerTopic.editLineHint': 'This is the text your profile and resume will show.',
    'careerTopic.editLinesHint': 'Write one per line. Each line becomes its own entry.',
    'careerTopic.tooMany': 'Save at most {count} at a time.',
    'careerTopic.addByInterview': 'Add by interview',
    'careerTopic.addByInterviewTo': 'Add by interview: {section}',
    'careerInterview.title': 'Career Interview',
    'careerInterview.opening': 'Which company or organization was your most recent role with?',
    'careerInterview.openingNext': 'Let us add another role. Which company or organization was it with?',
    'careerInterview.startNew': 'Start a new interview',
    'careerInterview.agentTyping': 'The career agent is writing...',
    'careerInterview.listen': 'Listen',
    'careerInterview.stopListening': 'Stop',
    'careerInterview.listenError': 'Unable to play this message',
    'careerInterview.progressFacts': '{count} of {total} facts collected',
    'careerInterview.tabChat': 'Chat',
    'careerInterview.tabPreview': 'Preview',
    'careerInterview.previewTitle': 'Resume preview',
    'careerInterview.previewUpdated': 'Updated',
    'careerInterview.previewEmpty': 'Your resume will take shape here as your profile grows.',
    'careerInterview.previewPending': 'Not confirmed yet',
    'careerInterview.previewNote': 'The dashed block joins your profile only when you confirm it.',
    'careerInterview.previewEdit': 'Edit your profile',
    'careerInterview.sendPlaceholder': 'Describe your work experience...',
    'careerInterview.send': 'Send',
    'careerInterview.sending': 'Sending...',
    'careerInterview.retry': 'Retry',
    'careerInterview.startErrorTitle': 'Unable to start the interview',
    'careerInterview.startErrorDescription': 'Please try again.',
    'careerInterview.agentUnavailableTitle': 'The career agent is unavailable',
    'careerInterview.agentUnavailableDescription':
      'Your message was kept. Try again in a moment.',
    'careerInterview.versionConflictTitle': 'The interview was updated',
    'careerInterview.versionConflictDescription':
      'Showing the latest state. Review it and continue.',
    'careerInterview.sessionErrorTitle': 'Something went wrong',
    'careerInterview.sessionErrorDescription': 'Please try again.',
    'careerInterview.sessionExpiredTitle': 'Session expired',
    'careerInterview.sessionExpiredDescription': 'Please log in again to continue the interview.',
    'careerInterview.cancel': 'Cancel interview',
    'careerInterview.cancelTitle': 'Cancel this interview?',
    'careerInterview.cancelDescription':
      'Your confirmed experience stays on your profile. The unfinished conversation is discarded.',
    'careerInterview.cancelConfirm': 'Yes, cancel',
    'careerInterview.keepGoing': 'Keep going',
    'careerInterview.proposalTitle': 'Review this proposal',
    'careerInterview.proposalDescription':
      'Confirm the details before they join your profile.',
    'careerInterview.accept': 'Accept',
    'careerInterview.edit': 'Edit',
    'careerInterview.reject': 'Reject',
    'careerInterview.saveEdited': 'Save changes',
    'careerInterview.confirming': 'Saving...',
    'careerInterview.editHint': 'All five fields are required.',
    'careerInterview.factNotProvided': 'Not provided',
    'careerInterview.fieldEmployer': 'Employer',
    'careerInterview.fieldJobTitle': 'Job title',
    'careerInterview.fieldStartDate': 'Start date',
    'careerInterview.fieldEndDate': 'End date',
    'careerInterview.fieldResponsibilities': 'Responsibilities',
    'careerInterview.progressConfirmed': '{count} confirmed',
    'careerInterview.statusNotStarted': 'Not started',
    'careerInterview.statusInProgress': 'In progress',
    'careerInterview.statusAwaitingConfirmation': 'Awaiting confirmation',
    'careerInterview.statusCompleted': 'Completed',
    'careerInterview.statusCancelled': 'Cancelled',
    'careerInterview.completedNotice': 'This interview is complete.',
    'careerInterview.cancelledNotice': 'This interview was cancelled.',
    'careerInterview.viewProfile': 'View profile',
    'careerInterview.agentLabel': 'Career Agent',
    'careerInterview.youLabel': 'You',
    'careerInterview.voiceMic': 'Use voice',
    'careerInterview.voiceStopRecording': 'Stop recording',
    'careerInterview.voiceRecording': 'Recording',
    'careerInterview.voiceLiveTranscribing': 'Transcribing live as you speak...',
    'careerInterview.voiceTranscribing': 'Transcribing your recording...',
    'careerInterview.voiceUnavailableUnsupported':
      'Voice input is not available in this browser. You can still type your answer.',
    'careerInterview.voiceUnavailableDenied':
      'Microphone access was denied. Allow microphone access in your browser settings to use voice input, or type your answer.',
    'careerInterview.voiceRepeatTitle': 'I could not hear that',
    'careerInterview.voiceRepeatDescription':
      'Please speak again, a little slower and closer to the microphone.',
    'careerInterview.voiceInputErrorTitle': 'That recording could not be used',
    'careerInterview.voiceInputErrorDescription':
      'Try recording again, or type your answer instead.',
  },
  pt: {
    'app.name': 'Resume Feedback',
    'nav.profile': 'Perfil',
    'nav.careerProfile': 'Perfil de Carreira',
    'nav.signOut': 'Sair',
    'nav.signIn': 'Entrar',
    'nav.about': 'Sobre',
    'nav.menuTitle': 'Menu de navegação',
    'nav.menuDescription': 'Links principais e ações da conta.',
    'language.switchLabel': 'Idioma',
    'language.english': 'Inglês',
    'language.portuguese': 'Português',
    'feedback.cardTitle': 'Revisão da IA',
    'feedback.cardDescription': 'Revisão da versão selecionada do CV, incluindo progresso entre versões quando disponível.',
    'feedback.noAnalysisEyebrow': 'Sem análise ainda',
    'feedback.noAnalysisTitle': 'Gerar uma revisão estilo recruiter',
    'feedback.noAnalysisDescription': 'Crie um resumo executivo, destaque o que já funciona e mostre as lacunas de maior impacto.',
    'feedback.generate': 'Gerar Feedback',
    'feedback.regenerate': 'Gerar novamente',
    'feedback.legacy': 'Esta revisão usa um formato antigo. Gere novamente para receber a versão mais recente.',
    'feedback.failedEyebrow': 'Revisão falhou',
    'feedback.failedTitle': 'A execução do feedback não terminou',
    'feedback.unsupportedDocumentTitle': 'Este ficheiro não é um CV',
    'feedback.unsupportedDocumentDescription': 'Este PDF parece ser um livro, artigo ou documento longo, por isso o feedback da IA não foi gerado. Carregue um CV em PDF.',
    'feedback.unreadableDocumentDescription': 'Não foi possível ler texto suficiente deste PDF para gerar feedback. Carregue um CV em PDF com texto selecionável.',
    'feedback.tryAgain': 'Tentar novamente',
    'feedback.interruptedEyebrow': 'Revisão interrompida',
    'feedback.interruptedTitle': 'Não foi possível carregar o feedback mais recente',
    'feedback.reload': 'Recarregar revisão',
    'feedback.pendingEyebrow': 'Revisão da IA pendente',
    'feedback.pendingTitle': 'A revisão da IA ainda está a ser gerada',
    'feedback.pendingDescription': 'O job terminou, mas o documento de revisão mais recente ainda não está disponível. Tente atualizar em instantes.',
    'feedback.emptyEyebrow': 'Sem feedback',
    'feedback.emptyTitle': 'A revisão terminou sem conteúdo visível',
    'feedback.emptyDescription': 'Gere a análise novamente para pedir uma nova revisão desta versão.',
    'feedback.timeout': 'A revisão da IA demorou demasiado. Tente gerar novamente.',
    'feedback.failedDefault': 'A revisão da IA falhou.',
    'feedback.loadError': 'Não foi possível carregar o feedback da IA.',
    'feedback.regenerateError': 'Não foi possível gerar o feedback novamente.',
    'feedback.progressUnavailable': 'A comparação de progresso não está disponível neste momento.',
    'feedback.summaryFallback': 'Não há resumo da IA disponível para esta versão.',
    'feedback.forVersion': 'Feedback para v{version}',
    'feedback.overallAssessment': 'Avaliação geral',
    'feedback.strengthSignals': 'Pontos fortes',
    'feedback.gapsToClose': 'Lacunas a fechar',
    'feedback.aiFeedback': 'Feedback da IA',
    'feedback.strengthDescription': 'Estas partes já ajudam a versão atual a parecer clara e credível.',
    'feedback.gapsDescription': 'Trate estes pontos como as mudanças de maior impacto para a versão atual.',
    'feedback.noStrengths': 'Nenhum ponto forte foi retornado.',
    'feedback.noGaps': 'Nenhuma lacuna foi retornada.',
    'feedback.processingEyebrow': 'Em progresso',
    'feedback.processingTitle': 'A rever este CV como um recruiter',
    'feedback.processingDescription': 'O modelo está a avaliar posicionamento, qualidade das evidências, cobertura de skills e se o CV está no nível pretendido.',
    'feedback.buildingFeedback': 'A gerar feedback',
    'feedback.usuallyFinishes': 'Normalmente termina em poucos segundos.',
    'feedback.statusQueued': 'Na fila',
    'feedback.statusAnalyzing': 'A analisar',
    'feedback.statusReady': 'Pronto',
    'feedback.statusRetry': 'Precisa repetir',
    'feedback.statusUnsupported': 'Ficheiro não suportado',
    'progress.titleVersions': 'Progresso da v{from} para a v{to}',
    'progress.titleFallback': 'Progresso desde a versão anterior',
    'progress.startsAfterSecond': 'A comparação de progresso começa depois de carregar uma segunda versão.',
    'progress.buildingTitle': 'A criar comparação entre versões',
    'progress.buildingDescription': 'A revisão da IA ainda está em processamento. Os insights de progresso aparecem quando esta versão terminar.',
    'progress.pending': 'Pendente',
    'progress.unavailable': 'A comparação de progresso ainda não está disponível para esta versão.',
    'progress.changedTitle': 'Como esta versão mudou em relação ao CV anterior',
    'progress.status': 'Estado',
    'progress.score': 'Pontuação',
    'progress.notScored': 'Sem pontuação',
    'progress.whatImproved': 'O que melhorou',
    'progress.whatImprovedDescription': 'Sinais que ficaram mais fortes nesta versão.',
    'progress.noImprovements': 'Nenhuma melhoria detectada nesta comparação.',
    'progress.stillNeedsWork': 'Ainda precisa melhorar',
    'progress.stillNeedsWorkDescription': 'Problemas que continuam por resolver desde a versão anterior.',
    'progress.noUnchanged': 'Nenhum item nesta categoria para a comparação atual.',
    'progress.newIssues': 'Novos problemas',
    'progress.newIssuesDescription': 'Problemas introduzidos ou mais visíveis nesta versão.',
    'progress.noNewIssues': 'Nenhum item nesta categoria para a comparação atual.',
    'progress.statusUpdated': 'Atualizado',
    'progress.statusNoMajorChange': 'Sem grande mudança',
    'progress.statusNeedsReview': 'Precisa de revisão',
    'progress.statusUnknown': 'Desconhecido',
    'upload.addNewVersion': 'Adicionar nova versão',
    'upload.uploadResume': 'Carregar CV',
    'upload.addVersionDescription': 'Adicione uma nova versão a um CV existente',
    'upload.uploadDescription': 'Carregue o seu CV e receba feedback da IA em minutos',
    'upload.titleOptional': 'Título (opcional)',
    'upload.titlePlaceholder': 'Exemplo: CV para atendimento ao cliente',
    'upload.dropResume': 'Arraste e solte o seu CV aqui',
    'upload.browse': 'ou clique para procurar',
    'upload.selectFile': 'Selecionar ficheiro',
    'upload.pdfLimit': 'PDF | Máx. 10 MB',
    'upload.uploadingResume': 'A carregar CV...',
    'upload.uploading': 'A carregar...',
    'upload.addVersion': 'Adicionar versão',
    'resumes.loadErrorTitle': 'Não foi possível carregar os CVs',
    'resumes.loadErrorDescription': 'Tente novamente.',
    'resumes.workflowBadge': 'Fluxos de CV',
    'resumes.title': 'Meu fluxo de CV',
    'resumes.description': 'Reabra drafts ativos, adicione novas versões e fixe fluxos importantes para acesso rápido.',
    'resumes.searchPlaceholder': 'Pesquisar fluxos',
    'resumes.newResume': 'Novo CV',
    'resumes.totalWorkflows': 'Total de fluxos',
    'resumes.activeWorkflows': 'Fluxos ativos',
    'resumes.newestWorkflow': 'Fluxo mais recente',
    'resumes.noneYet': 'Ainda nenhum',
    'resumes.emptyTitle': 'Ainda não tem nenhum fluxo de CV',
    'resumes.emptyDescription':
      'Carregue o seu primeiro CV para iniciar um fluxo de feedback com versões, ou crie o seu perfil de carreira se ainda não tiver um CV.',
    'resumes.emptyAction': 'Carregar CV',
    'resumes.emptySecondaryAction': 'Criar o meu perfil de carreira',
    'resumes.noResultsTitle': 'Nenhum fluxo encontrado',
    'resumes.noResultsDescription': 'Tente pesquisar com outro título.',
    'resumes.pinned': 'Fixados',
    'resumes.pinnedDescription': 'Fluxos de alta prioridade ficam no topo do dashboard.',
    'resumes.searchResults': 'Resultados da pesquisa',
    'resumes.allWorkflows': 'Todos os fluxos',
    'resumes.recentWorkflows': 'Fluxos recentes',
    'resumes.sortedDescription': 'Ordenado primeiro por fixados e depois pela data mais recente.',
    'details.back': 'Voltar aos fluxos',
    'details.untitled': 'CV sem título',
    'details.active': 'ativo',
    'details.versions': 'versões',
    'details.previewing': 'A visualizar',
    'details.activeVersion': 'versão ativa',
    'details.createShareLink': 'Criar link de partilha',
    'details.addVersion': 'Adicionar versão',
    'details.delete': 'Eliminar',
    'details.deleteResumeTitle': 'Eliminar CV?',
    'details.deleteResumeDescription': 'Esta ação não pode ser desfeita. Todas as versões serão removidas.',
    'details.deleteError': 'Não foi possível eliminar o CV',
    'details.shareError': 'Não foi possível criar o link de partilha',
    'details.revokeError': 'Não foi possível revogar o link',
    'details.cancel': 'Cancelar',
    'notFound.message': 'Página não encontrada',
    'errors.general': 'Algo correu mal. Tente novamente.',
    'notFound.home': 'Voltar ao início',
    'featured.back': 'Voltar a Sobre',
    'featured.eyebrow': 'Projeto em destaque',
    'featured.title': 'Publicação no LinkedIn sobre o destaque no Handshake AI Showcase',
    'featured.description': 'Esta publicação partilha o reconhecimento do projeto no Handshake AI Showcase e explica a direção do produto: feedback de IA que acompanha as versões do CV.',
    'featured.open': 'Abrir no LinkedIn',
    'featured.embedTitle': 'Publicação do LinkedIn',
    'profile.loadErrorTitle': 'Não foi possível carregar o perfil',
    'profile.loadErrorDescription': 'Não conseguimos carregar os dados do seu perfil.',
    'profile.noChangesTitle': 'Sem alterações',
    'profile.noChangesDescription': 'Nenhum campo foi alterado.',
    'profile.updatedTitle': 'Perfil atualizado',
    'profile.updatedDescription': 'As suas informações foram guardadas.',
    'profile.saveErrorTitle': 'Não foi possível guardar o perfil',
    'profile.saveErrorDescription': 'Não conseguimos atualizar o seu perfil.',
    'profile.invalidImageTitle': 'Formato de ficheiro inválido',
    'profile.invalidImageDescription': 'Use PNG, JPG, JPEG ou WEBP.',
    'profile.imageTooLargeTitle': 'Ficheiro demasiado grande',
    'profile.imageTooLargeDescription': 'O tamanho máximo é 2 MB.',
    'profile.photoUpdatedTitle': 'Foto atualizada',
    'profile.photoUpdatedDescription': 'A sua foto de perfil foi carregada com sucesso.',
    'profile.photoErrorTitle': 'O carregamento falhou',
    'profile.photoErrorDescription': 'Não conseguimos carregar a imagem.',
    'profile.discardedTitle': 'Alterações descartadas',
    'profile.discardedDescription': 'Os campos voltaram ao último estado guardado.',
    'profile.refreshedTitle': 'Perfil recarregado',
    'profile.refreshedDescription': 'Os dados foram recarregados.',
    'profile.deactivatedTitle': 'Conta desativada',
    'profile.deactivatedDescription': 'A sua conta foi desativada. Pode reativá-la mais tarde na página de entrada.',
    'profile.deactivateErrorTitle': 'Não foi possível desativar a conta',
    'profile.deactivateErrorDescription': 'Não conseguimos desativar a sua conta.',
    'profile.deletedTitle': 'Conta eliminada',
    'profile.deletedDescription': 'A sua conta foi eliminada permanentemente.',
    'profile.deleteErrorTitle': 'Não foi possível eliminar a conta',
    'profile.deleteErrorDescription': 'Não conseguimos eliminar a sua conta.',
    'profile.noName': 'Sem nome',
    'auth.welcomeBack': 'Bem-vindo/a de volta.',
    'auth.googleSuccessTitle': 'Sessão iniciada com Google',
    'auth.googleErrorTitle': 'Não foi possível entrar com Google',
    'auth.googleErrorDescription': 'Não foi possível confirmar a sua conta Google.',
    'auth.googleNoToken': 'A Google não enviou a confirmação de entrada.',
    'auth.loginSuccessTitle': 'Sessão iniciada',
    'auth.loginErrorTitle': 'Não foi possível entrar',
    'auth.invalidCredentials': 'Email ou palavra-passe incorretos.',
    'auth.emailTaken': 'Já existe uma conta com este email.',
    'auth.accountDisabled': 'Esta conta está desativada. Pode reativá-la.',
    'auth.registerInvalidTitle': 'Erro no registo',
    'auth.passwordMismatch': 'As palavras-passe não coincidem.',
    'auth.passwordTooShort': 'A palavra-passe deve ter pelo menos {min} caracteres.',
    'auth.registerSuccessTitle': 'Conta criada',
    'auth.registerSuccessDescription': 'A sua sessão foi iniciada automaticamente.',
    'auth.registerErrorTitle': 'O registo falhou',
    'auth.registerErrorDescription': 'Não foi possível criar a sua conta.',
    'auth.reactivateSuccessTitle': 'Conta reativada',
    'auth.reactivateSuccessDescription': 'A sua conta foi reativada com sucesso.',
    'auth.reactivateErrorTitle': 'A reativação falhou',
    'auth.reactivateErrorDescription': 'Não foi possível reativar a sua conta.',
    'auth.profileSettings': 'Definições do perfil',
    'shared.unavailable': 'Link indisponível',
    'shared.invalid': 'Este link de partilha já não é válido.',
    'shared.notFound': 'Este link de partilha não foi encontrado.',
    'shared.expired': 'Este link de partilha expirou.',
    'shared.revoked': 'Este link de partilha foi revogado.',
    'shared.limitReached': 'Este link de partilha atingiu o limite de usos.',
    'shared.commentsErrorTitle': 'Não foi possível carregar os comentários',
    'shared.tryAgain': 'Tente novamente.',
    'shared.commentAdded': 'Comentário adicionado!',
    'shared.viewOnly': 'Apenas visualizar',
    'shared.viewAndComment': 'Visualizar e comentar',
    'shared.title': 'CV partilhado',
    'shared.openInNewTab': 'Abrir num novo separador',
    'shared.comments': 'Comentários',
    'shared.signInToComment': 'Entre para ver e adicionar comentários.',
    'shared.signIn': 'Entrar',
    'upload.targetedTitle': 'Carregar versão direcionada',
    'upload.targetedDescription': 'Adicione uma nova versão do CV e associe-a à oportunidade escolhida.',
    'upload.addTargetedVersion': 'Adicionar versão direcionada',
    'upload.invalidTypeTitle': 'Tipo de ficheiro inválido',
    'upload.invalidTypeDescription': 'Só são aceites ficheiros PDF.',
    'upload.tooLargeTitle': 'Ficheiro demasiado grande',
    'upload.tooLargeDescription': 'O tamanho máximo é 10 MB.',
    'upload.targetedAddedTitle': 'Versão direcionada adicionada',
    'upload.targetedAddedDescription': 'A nova versão foi associada à oportunidade.',
    'upload.versionAddedTitle': 'Nova versão adicionada',
    'upload.versionAddedDescription': 'A nova versão foi adicionada com sucesso.',
    'upload.createdTitle': 'CV criado',
    'upload.createdDescription': 'O seu CV foi carregado com sucesso.',
    'upload.errorTitle': 'Não foi possível carregar o CV',
    'upload.errorDescription': 'Tente novamente.',
    'resumes.matchingOne': '1 fluxo encontrado',
    'resumes.matchingMany': '{count} fluxos encontrados',
    'details.loadError': 'Não foi possível carregar o CV',
    'details.tryAgain': 'Tente novamente.',
    'details.linkCreatedTitle': 'Link criado e copiado',
    'details.linkCreatedDescription': 'O link de partilha foi copiado para a área de transferência.',
    'details.linkRevoked': 'Link revogado',
    'details.resumeDeleted': 'CV eliminado',
    'details.selectReviewVersion': 'Selecione uma versão para ver o feedback da IA.',
    'preview.title': 'Pré-visualização do CV',
    'preview.version': 'Versão',
    'preview.current': 'Atual',
    'preview.downloadVersion': 'Descarregar versão',
    'preview.loading': 'A carregar pré-visualização do PDF...',
    'preview.unable': 'Não foi possível carregar o PDF.',
    'preview.selectVersion': 'Selecione uma versão para pré-visualizar o ficheiro do CV.',
    'history.title': 'Histórico de versões',
    'history.empty': 'Nenhuma versão disponível.',
    'history.jump': 'Ir para versão',
    'history.currentSuffix': 'Atual',
    'history.older': 'Versões antigas',
    'history.preview': 'Pré-visualizar',
    'history.download': 'Descarregar',
    'careerNav.label': 'Páginas de carreira',
    'careerNav.build': 'Criar perfil',
    'careerNav.profile': 'Perfil de Carreira',
    'careerNav.resumes': 'CVs',
    'careerNav.confirmedCount': '{count} confirmados no seu perfil',
    'careerProfile.filterLabel': 'Mostrar uma secção',
    'careerProfile.filterAll': 'Todas',
    'careerProfile.sectionEmpty': 'Ainda não há nada aqui.',
    'careerProfile.experienceOptional': 'Não tem experiência profissional? A educação, a formação, as línguas ou as competências chegam para criar um CV.',
    'careerResumes.omitted': 'Ficam fora do PDF porque estão vazias: {sections}.',
    'careerResumes.experienceOptional': 'Pode criar um CV sem experiência profissional.',
    'quickBuild.clear': 'Limpar texto',
    'quickBuild.undoClear': 'Repor texto',
    'quickBuild.reviewCount': '{count} por rever',
    'quickBuild.previewPendingNote': 'O que está a tracejado só entra no seu perfil quando o confirmar.',
    'careerInterview.factsTitle': 'O que já sabemos sobre este emprego',
    'careerInterview.factKnown': '(recolhido)',
    'careerInterview.factMissing': '(por perguntar)',
    'careerInterview.voiceReviewHint': 'O que disser fica escrito aqui para rever. Nada é enviado até carregar em Enviar.',
    'careerProfile.title': 'Perfil de Carreira',
    'careerProfile.description': 'O seu histórico profissional, educação, formação, línguas e competências confirmados.',
    'careerProfile.emptyTitle': 'Ainda não há experiência confirmada',
    'careerProfile.emptyDescription': 'Carregue um CV para criar o seu perfil a partir dele, ou complete uma entrevista de carreira para adicionar experiência profissional confirmada ao seu perfil.',
    'careerProfile.startInterview': 'Começar entrevista',
    'careerProfile.uploadCv': 'Carregar um CV',
    'careerProfile.importConflictTitle': 'Termine ou cancele primeiro a sua entrevista aberta',
    'careerProfile.importConflictDescription':
      'Já existe uma entrevista de carreira aberta. Termine-a ou cancele-a antes de criar o seu perfil a partir de um CV.',
    'careerProfile.importUnreadableTitle': 'Não foi possível ler este CV',
    'careerProfile.importUnreadableDescription':
      'Não foi possível ler o texto do CV, ou faltam informações de que o perfil precisa. Experimente a entrevista de carreira.',
    'careerProfile.importErrorTitle': 'Não foi possível criar o seu perfil a partir deste CV',
    'careerProfile.importErrorDescription': 'Tente novamente.',
    'careerProfile.loadErrorTitle': 'Não foi possível carregar o perfil de carreira',
    'careerProfile.loadErrorDescription': 'Tente novamente.',
    'careerProfile.present': 'Atual',
    'careerProfile.untitledExperience': 'Experiência sem título',
    'careerProfile.edited': 'Editado',
    'careerProfile.saving': 'A guardar...',
    'careerProfile.editErrorTitle': 'Não foi possível guardar as alterações',
    'careerProfile.editErrorDescription': 'Tente novamente.',
    'careerProfile.deleteExperienceTitle': 'Eliminar esta experiência?',
    'careerProfile.deleteExperienceDescription':
      'Esta ação não pode ser desfeita. A experiência será removida do seu perfil.',
    'careerProfile.deleteErrorTitle': 'Não foi possível eliminar a experiência',
    'careerProfile.deleteErrorDescription': 'Tente novamente.',
    'careerProfile.deleting': 'A eliminar...',
    'careerProfile.workExperience': 'Experiência profissional',
    'careerProfile.addExperience': 'Adicionar outra experiência',
    'careerProfile.sectionEducation': 'Educação',
    'careerProfile.sectionEducationExample': 'ex.: Licenciatura em Informática, Universidade do Porto, 2020',
    'careerProfile.sectionTraining': 'Formação Profissional',
    'careerProfile.sectionTrainingExample': 'ex.: Certificado em gestão de projetos, 2023',
    'careerProfile.sectionLanguages': 'Línguas',
    'careerProfile.sectionLanguagesExample': 'ex.: Inglês, fluente',
    'careerProfile.sectionSkills': 'Competências',
    'careerProfile.sectionSkillsExample': 'ex.: Análise de dados',
    'careerProfile.saveEntry': 'Guardar',
    'careerProfile.addEntry': 'Adicionar',
    'careerProfile.addEntryTo': 'Adicionar a {section}',
    'careerProfile.newEntry': 'Nova entrada: {section}',
    'careerProfile.editEntry': 'Editar: {entry}',
    'careerProfile.deleteEntry': 'Eliminar: {entry}',
    'careerProfile.entryExists': 'Esta entrada já está no seu perfil',
    'careerProfile.addEntryErrorTitle': 'Não foi possível adicionar a entrada',
    'careerProfile.deleteEntryTitle': 'Eliminar esta entrada?',
    'careerProfile.deleteEntryDescription': '"{entry}" será removida do seu perfil. Esta ação não pode ser desfeita.',
    'careerProfile.deleteEntryErrorTitle': 'Não foi possível eliminar a entrada',
    'careerProfile.pasteText': 'Colar texto do CV',
    'careerProfile.summary': 'Resumo Profissional',
    'careerProfile.summaryEmpty': 'Algumas frases sobre si, no início do seu CV. Opcional.',
    'careerProfile.summaryAdd': 'Escrever resumo',
    'careerProfile.summaryEdit': 'Editar resumo',
    'careerProfile.summaryHint': 'Para remover o resumo, apague o texto e guarde.',
    'careerProfile.summaryCount': '{count} de {max} caracteres',
    'careerResumes.title': 'Crie o seu CV',
    'careerResumes.description': 'Transforme o seu perfil de carreira confirmado num PDF.',
    'careerResumes.emptyTitle': 'O seu perfil de carreira ainda está vazio',
    'careerResumes.emptyDescription':
      'Adicione um emprego, ou a sua educação, línguas ou competências. Depois pode criar aqui o seu CV.',
    'careerResumes.createTitle': 'CV em PDF',
    'careerResumes.createDescription':
      'Os títulos e as datas ficam em português. O resto fica tal como o confirmou.',
    'careerResumes.nameMissing':
      'A sua conta ainda não tem nome, por isso o PDF vai usar a primeira parte do seu email.',
    'careerResumes.addName': 'Adicionar o meu nome',
    'careerResumes.create': 'Criar PDF',
    'careerResumes.createAgain': 'Criar uma nova versão',
    'careerResumes.creating': 'A criar o seu PDF...',
    'careerResumes.creatingHint':
      'Costuma demorar menos de um minuto. Pode sair desta página: o PDF vai ficar junto dos seus outros CVs.',
    'careerResumes.doneTitle': 'O seu PDF está pronto',
    'careerResumes.doneDescription':
      'Está guardado junto dos seus CVs, e a análise começa sozinha.',
    'careerResumes.createdOn': 'Criado em {date}',
    'careerResumes.open': 'Abrir',
    'careerResumes.download': 'Descarregar',
    'careerResumes.downloadError': 'Não foi possível descarregar o PDF. Tente novamente.',
    'careerResumes.outdatedTitle': 'O seu perfil mudou',
    'careerResumes.outdatedDescription':
      'O seu último PDF não tem estas alterações. Crie uma nova versão para as incluir.',
    'careerResumes.failed':
      'Não foi possível criar o PDF. O seu perfil não mudou, pode tentar novamente.',
    'careerResumes.unreachable':
      'Não conseguimos verificar o seu PDF. Pode ainda estar a caminho.',
    'careerResumes.checkAgain': 'Verificar novamente',
    'careerResumes.errorUnavailable': 'Não funcionou. Tente novamente daqui a pouco.',
    'careerResumes.errorReadOnly':
      'Esta conta não pode criar CVs. Crie a sua própria conta para o fazer.',
    'careerResumes.errorEmpty': 'O seu perfil de carreira está vazio. Adicione algo primeiro.',
    'careerResumes.previewNote':
      'O PDF mostra também o email e o telefone da sua conta, e o aspeto é um pouco diferente.',
    'quickBuild.pageTitle': 'Crie o seu perfil de carreira',
    'quickBuild.pageDescription': 'Escolha como começar. Nada entra no seu perfil sem a sua confirmação.',
    'quickBuild.modeLabel': 'Como criar o seu perfil',
    'quickBuild.modeQuick': 'Criação rápida',
    'quickBuild.modeQuickHint': 'Cole o que já tem e reveja o que encontrarmos.',
    'quickBuild.modeGuided': 'Entrevista guiada',
    'quickBuild.modeGuidedHint': 'Responda a perguntas sobre um tema de cada vez.',
    'quickBuild.pasteTitle': 'Comece com o que já tem',
    'quickBuild.pasteDescription': 'Cole o texto do seu CV ou notas sobre a sua carreira. Revê tudo antes de ser guardado.',
    'quickBuild.pasteLabel': 'Cole aqui o texto sobre a sua carreira',
    'quickBuild.tooLong': 'Este texto é demasiado longo.',
    'quickBuild.read': 'Ler o meu texto',
    'quickBuild.reading': 'A ler o seu texto...',
    'quickBuild.stillReading': 'Ainda a ler. Textos longos podem demorar até um minuto.',
    'quickBuild.reviewTitle': 'Reveja o que encontrámos',
    'quickBuild.reviewDescription': 'Corrija ou remova o que quiser. Cada emprego precisa dos cinco campos.',
    'quickBuild.job': 'Emprego {number}',
    'quickBuild.remove': 'Remover',
    'quickBuild.removeJob': 'Remover: {job}',
    'quickBuild.sectionLabel': '{section} (um por linha)',
    'quickBuild.confirm': 'Confirmar e guardar',
    'quickBuild.editText': 'Voltar ao meu texto',
    'quickBuild.textIsPortuguese': 'O seu texto está em português. Mudar para português?',
    'quickBuild.textIsEnglish': 'O seu texto está em inglês. Mudar para inglês?',
    'quickBuild.switchLanguage': 'Mudar',
    'quickBuild.keepLanguage': 'Manter',
    'quickBuild.emptyTitle': 'Não encontrámos empregos nem competências para adicionar',
    'quickBuild.emptyDescription': 'Uma descrição geral do seu perfil não chega. Inclua pelo menos um emprego com empregador, cargo e datas, ou uma lista da sua educação, línguas ou competências. A entrevista guiada também pode ajudar.',
    'quickBuild.addByHand': 'Adicionar competências',
    'quickBuild.doneTitle': 'Guardado no seu perfil',
    'quickBuild.doneSaved': 'Itens adicionados: {count}.',
    'quickBuild.doneSkipped': 'Já estavam no seu perfil e foram ignorados: {count}.',
    'quickBuild.doneAlready': 'Este texto já tinha sido guardado. Faça alterações no seu Perfil de Carreira.',
    'quickBuild.pasteMore': 'Colar outro texto',
    'quickBuild.previewNote': 'A pré-visualização mostra o que já está no seu perfil.',
    'quickBuild.fieldRequired': 'Preencha este campo.',
    'quickBuild.fieldTooLong': 'Este texto é demasiado longo. O limite é de 1024 caracteres.',
    'quickBuild.fieldStartDate': 'Use o mês e o ano, por exemplo março de 2022.',
    'quickBuild.fieldEndDate': 'Use o mês e o ano, por exemplo março de 2022, ou "presente".',
    'quickBuild.fieldDateOrder': 'A data de fim é anterior à data de início.',
    'quickBuild.fieldDateRange': 'Verifique o ano.',
    'quickBuild.errorFields': 'Alguns campos precisam de correção antes de guardar.',
    'quickBuild.errorInProgress': 'O seu texto ainda está a ser lido. Tente novamente daqui a pouco.',
    'quickBuild.errorNotFound': 'Esta revisão já não está disponível. Volte ao seu texto e leia-o novamente.',
    'quickBuild.errorInvalid': 'Não foi possível usar este texto. Verifique-o e tente novamente.',
    'quickBuild.errorUnavailable': 'Não funcionou. O seu texto continua aqui, tente novamente daqui a pouco.',
    'careerTopic.label': 'Sobre o que quer falar?',
    'careerTopic.hint':
      'Cada tema é uma entrevista à parte. Pode mudar de tema e voltar a uma que ficou a meio.',
    'careerTopic.openingEducation': 'Que curso ou grau de ensino quer acrescentar?',
    'careerTopic.openingTraining': 'Que curso, formação ou certificado quer acrescentar?',
    'careerTopic.openingLanguages': 'Que línguas fala, e qual é o seu nível em cada uma?',
    'careerTopic.openingSkills':
      'Que competências quer acrescentar? Por exemplo, ferramentas que usa ou coisas que sabe fazer.',
    'careerTopic.addEducation': 'Acrescentar outro curso',
    'careerTopic.addTraining': 'Acrescentar outra formação',
    'careerTopic.addLanguages': 'Acrescentar mais línguas',
    'careerTopic.addSkills': 'Acrescentar mais competências',
    'careerTopic.fieldQualification': 'Curso ou grau',
    'careerTopic.fieldCourse': 'Curso ou formação',
    'careerTopic.fieldInstitution': 'Instituição',
    'careerTopic.fieldProvider': 'Entidade formadora',
    'careerTopic.fieldPeriod': 'Quando',
    'careerTopic.factsTitle': 'O que já sabemos',
    'careerTopic.noneGiven': 'não indicado',
    'careerTopic.answerPlaceholder': 'Escreva a sua resposta...',
    'careerTopic.skip': 'Não tenho nada a acrescentar aqui',
    'careerTopic.chooseAnother': 'Também pode escolher outro tema acima.',
    'careerTopic.nothingNew':
      'Tudo o que confirmou já estava no seu perfil, por isso nada foi acrescentado.',
    'careerTopic.cancelDescription':
      'O que já está no seu perfil fica lá. Esta conversa por terminar é descartada. As entrevistas sobre outros temas não são afetadas.',
    'careerTopic.unavailableTitle': 'Este tema ainda não está disponível',
    'careerTopic.unavailableDescription': 'Tente mais tarde ou escolha outro tema acima.',
    'careerTopic.proposalDescription': 'Confirme antes de entrar no seu perfil.',
    'careerTopic.savedAs': 'O que será guardado:',
    'careerTopic.editLineHint': 'Este é o texto que o seu perfil e o seu CV vão mostrar.',
    'careerTopic.editLinesHint': 'Escreva uma por linha. Cada linha é guardada em separado.',
    'careerTopic.tooMany': 'Guarde no máximo {count} de cada vez.',
    'careerTopic.addByInterview': 'Acrescentar por entrevista',
    'careerTopic.addByInterviewTo': 'Acrescentar por entrevista: {section}',
    'careerInterview.title': 'Entrevista de Carreira',
    'careerInterview.opening': 'Em que empresa ou organização trabalhou mais recentemente?',
    'careerInterview.openingNext': 'Vamos adicionar outro cargo. Em que empresa ou organização foi?',
    'careerInterview.startNew': 'Começar uma nova entrevista',
    'careerInterview.agentTyping': 'O agente de carreira está a escrever...',
    'careerInterview.listen': 'Ouvir',
    'careerInterview.stopListening': 'Parar',
    'careerInterview.listenError': 'Não foi possível reproduzir esta mensagem',
    'careerInterview.progressFacts': '{count} de {total} dados recolhidos',
    'careerInterview.tabChat': 'Conversa',
    'careerInterview.tabPreview': 'Pré-visualização',
    'careerInterview.previewTitle': 'Pré-visualização do CV',
    'careerInterview.previewUpdated': 'Atualizada',
    'careerInterview.previewEmpty': 'O seu CV vai ganhar forma aqui à medida que o seu perfil cresce.',
    'careerInterview.previewPending': 'Por confirmar',
    'careerInterview.previewNote': 'O bloco a tracejado só entra no seu perfil quando o confirmar.',
    'careerInterview.previewEdit': 'Editar o seu perfil',
    'careerInterview.sendPlaceholder': 'Descreva a sua experiência profissional...',
    'careerInterview.send': 'Enviar',
    'careerInterview.sending': 'A enviar...',
    'careerInterview.retry': 'Tentar novamente',
    'careerInterview.startErrorTitle': 'Não foi possível iniciar a entrevista',
    'careerInterview.startErrorDescription': 'Tente novamente.',
    'careerInterview.agentUnavailableTitle': 'O agente de carreira está indisponível',
    'careerInterview.agentUnavailableDescription':
      'A sua mensagem foi guardada. Tente novamente daqui a pouco.',
    'careerInterview.versionConflictTitle': 'A entrevista foi atualizada',
    'careerInterview.versionConflictDescription':
      'A mostrar o estado mais recente. Reveja e continue.',
    'careerInterview.sessionErrorTitle': 'Algo correu mal',
    'careerInterview.sessionErrorDescription': 'Tente novamente.',
    'careerInterview.sessionExpiredTitle': 'Sessão expirada',
    'careerInterview.sessionExpiredDescription':
      'Inicie sessão novamente para continuar a entrevista.',
    'careerInterview.cancel': 'Cancelar entrevista',
    'careerInterview.cancelTitle': 'Cancelar esta entrevista?',
    'careerInterview.cancelDescription':
      'A sua experiência confirmada fica no seu perfil. A conversa por terminar é descartada.',
    'careerInterview.cancelConfirm': 'Sim, cancelar',
    'careerInterview.keepGoing': 'Continuar',
    'careerInterview.proposalTitle': 'Reveja esta proposta',
    'careerInterview.proposalDescription':
      'Confirme os detalhes antes de entrarem no seu perfil.',
    'careerInterview.accept': 'Aceitar',
    'careerInterview.edit': 'Editar',
    'careerInterview.reject': 'Rejeitar',
    'careerInterview.saveEdited': 'Guardar alterações',
    'careerInterview.confirming': 'A guardar...',
    'careerInterview.editHint': 'Os cinco campos são obrigatórios.',
    'careerInterview.factNotProvided': 'Não indicado',
    'careerInterview.fieldEmployer': 'Empregador',
    'careerInterview.fieldJobTitle': 'Cargo',
    'careerInterview.fieldStartDate': 'Data de início',
    'careerInterview.fieldEndDate': 'Data de fim',
    'careerInterview.fieldResponsibilities': 'Responsabilidades',
    'careerInterview.progressConfirmed': '{count} confirmadas',
    'careerInterview.statusNotStarted': 'Não iniciada',
    'careerInterview.statusInProgress': 'Em curso',
    'careerInterview.statusAwaitingConfirmation': 'À espera de confirmação',
    'careerInterview.statusCompleted': 'Concluída',
    'careerInterview.statusCancelled': 'Cancelada',
    'careerInterview.completedNotice': 'Esta entrevista está concluída.',
    'careerInterview.cancelledNotice': 'Esta entrevista foi cancelada.',
    'careerInterview.viewProfile': 'Ver perfil',
    'careerInterview.agentLabel': 'Agente de Carreira',
    'careerInterview.youLabel': 'Você',
    'careerInterview.voiceMic': 'Usar voz',
    'careerInterview.voiceStopRecording': 'Parar gravação',
    'careerInterview.voiceRecording': 'A gravar',
    'careerInterview.voiceLiveTranscribing': 'A transcrever em direto enquanto fala...',
    'careerInterview.voiceTranscribing': 'A transcrever a sua gravação...',
    'careerInterview.voiceUnavailableUnsupported':
      'A entrada por voz não está disponível neste navegador. Pode continuar a escrever a sua resposta.',
    'careerInterview.voiceUnavailableDenied':
      'O acesso ao microfone foi negado. Permita o acesso ao microfone nas definições do navegador para usar a entrada por voz, ou escreva a sua resposta.',
    'careerInterview.voiceRepeatTitle': 'Não consegui ouvir',
    'careerInterview.voiceRepeatDescription':
      'Fale outra vez, um pouco mais devagar e mais perto do microfone.',
    'careerInterview.voiceInputErrorTitle': 'Não foi possível usar essa gravação',
    'careerInterview.voiceInputErrorDescription':
      'Tente gravar outra vez, ou escreva a sua resposta.',
  },
};

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: (key: TranslationKey, values?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const stored = window.localStorage.getItem('resume-feedback-language');
    return stored === 'pt' ? 'pt' : 'en';
  });

  // Tells browsers and screen readers which language the page is in.
  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-PT' : 'en';
  }, [language]);

  const setLanguage = useCallback((nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage);
    window.localStorage.setItem('resume-feedback-language', nextLanguage);
  }, []);

  const t = useCallback(
    (key: TranslationKey, values?: Record<string, string | number>) => {
      let value = translations[language][key] ?? translations.en[key] ?? key;
      if (values) {
        Object.entries(values).forEach(([name, replacement]) => {
          value = value.replaceAll(`{${name}}`, String(replacement));
        });
      }
      return value;
    },
    [language],
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}
