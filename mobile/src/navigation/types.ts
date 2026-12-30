export type RootTabParamList = {
  FeedTab: undefined;
  ReelsTab: undefined;
  CameraTab: undefined;
  VaultTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Notifications: undefined;
  PublicProfile: { userId: string };
  PostDetail: { postId: string };
  Explore: { initialTab?: 'people' | 'nearby' | 'hashtags' } | undefined;
  Messages: undefined;
  Live: undefined;
  Create:
    | {
        initialMode?: 'post' | 'reel' | 'story';
        presetMediaUri?: string;
        presetMime?: string;
        presetFilterId?: string;
      }
    | undefined;
  CreatePage: undefined;
  CameraStudio: { initialTarget?: 'story' | 'vault' | 'reel' | 'post' } | undefined;
  Vault: { initialTab?: 'memories' | 'onlyme' } | undefined;
  EditProfile: undefined;
  ProDashboard: undefined;
  SavedArchive: { initialTab?: 'saved' | 'archive' | 'activity' } | undefined;
  PrivacyCenter:
    | { initialSection?: 'close_friends' | 'blocked' | 'muted' | 'hidden_words' | 'controls' }
    | undefined;
  NativeLegal: { page: 'privacy' | 'terms' | 'refund' | 'contact' | 'about' };
  ChatRoom: { threadId: string; title?: string };
  Wallet: undefined;
  Settings: undefined;
};
