export const AnalyticsEvents = {
    RegisterCaptchaLoad: 'REGISTER_CAPTCHA_LOAD',
    RegisterOpened: 'REGISTER_OPENED',
    RegisterCaptchaSolved: 'REGISTER_CAPTCHA_SOLVED',
    EmailConfirmed: 'EMAIL_CONFIRMED',
    FirstLoginBrowser: 'FIRST_LOGIN_BROWSER',
    FirstReviewBrowser: 'FIRST_REVIEW_BROWSER',
    RegisterAccepted: 'REGISTER_ACCEPTED',
    LoginSuccess: 'LOGIN_SUCCESS',
    CollectionCreated: 'COLLECTION_CREATED',
    CollectionPublished: 'COLLECTION_PUBLISHED',
    CollectionUnpublished: 'COLLECTION_UNPUBLISHED',
    CollectionViewed: 'COLLECTION_VIEWED',
    CollectionForked: 'COLLECTION_FORKED',
    CardCreated: 'CARD_CREATED',
    AiCardsGenerated: 'AI_CARDS_GENERATED',
    ReviewStarted: 'REVIEW_STARTED',
    ReviewCardAnswered: 'REVIEW_CARD_ANSWERED',
    ReviewFinished: 'REVIEW_FINISHED'
} as const;

export type AnalyticsEventName = typeof AnalyticsEvents[keyof typeof AnalyticsEvents];
