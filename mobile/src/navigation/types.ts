export type RootTabParamList = {
  FeedTab: undefined;
  ExploreTab: undefined;
  CameraTab: undefined;
  ReelsTab: undefined;
  MessagesTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Create: { initialMode?: 'post' | 'reel' | 'story' | 'page'; presetMediaUri?: string; presetMime?: string; presetFilterId?: string } | undefined;
  CameraStudio: { initialTarget?: 'story' | 'vault' | 'reel' | 'post' } | undefined;
  Vault: undefined;
  EditProfile: undefined;
  ProDashboard: undefined;
  SavedArchive: { initialTab?: 'saved' | 'archive' | 'activity' } | undefined;
  PrivacyCenter: { initialSection?: 'close_friends' | 'blocked' | 'muted' | 'hidden_words' | 'controls' } | undefined;
  NativeLegal: { page: 'privacy' | 'terms' | 'refund' | 'contact' | 'about' };
  ChatRoom: { threadId: string; title?: string };
  Wallet: undefined;
  Settings: undefined;
};
