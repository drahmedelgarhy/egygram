export type RootTabParamList = {
  FeedTab: undefined;
  ExploreTab: undefined;
  ReelsTab: undefined;
  MessagesTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Create: { initialMode?: 'post' | 'reel' | 'story' | 'page' } | undefined;
  ChatRoom: { threadId: string; title?: string };
  Wallet: undefined;
  Settings: undefined;
};
