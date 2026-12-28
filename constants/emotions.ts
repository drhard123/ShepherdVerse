export type Emotion = {
  id: string;
  emoji: string;
  /** Tile text, e.g. "Anxious". */
  label: string;
  /** Badge on saved verses, e.g. "Anxiety". Verses saved by earlier versions use the same words. */
  topic: string;
  title: string;
  comfort: string;
  prayer: string;
  color: string;
  /** Artwork from cardTemplates. */
  template: string;
  verses: string[];
};

export type EmotionGroup = {
  title: string;
  subtitle: string;
  /** Adds a gentle reminder to reach out to someone after the verses. */
  heavy?: boolean;
  emotions: Emotion[];
};

export const UNSURE: Emotion = {
  id: 'unsure', emoji: '🤍', label: 'Not sure', topic: 'Comfort', color: '#D4AF37', template: 'heaven',
  title: "When you can't name it", comfort: "You don't need the right words. He already knows.",
  prayer: "Lord, I can't explain what I feel, but You know me completely. Meet me here and lead me gently. Amen.",
  verses: ['psalm 139:1', 'romans 8:26', 'matthew 11:28', 'psalm 46:10', 'lamentations 3:22'],
};

export const EMOTION_GROUPS: EmotionGroup[] = [
  {
    title: 'My heart is heavy', subtitle: 'Comfort for hard days', heavy: true,
    emotions: [
      {
        id: 'anxious', emoji: '😰', label: 'Anxious', topic: 'Anxiety', color: '#7B68EE', template: 'waters',
        title: 'When you feel anxious', comfort: 'Take a slow breath. You are held.',
        prayer: 'Father, I give You what I cannot control. Quiet my thoughts and let Your peace guard my heart. Amen.',
        verses: ['matthew 6:34', 'philippians 4:6', 'psalm 94:19', '1 peter 5:7', 'john 14:27'],
      },
      {
        id: 'sad', emoji: '😢', label: 'Sad', topic: 'Sadness', color: '#4682B4', template: 'dove',
        title: 'When you feel sad', comfort: 'Your tears matter to Him.',
        prayer: 'Lord, stay close to me in this sadness. Hold me now, and bring joy again in Your time. Amen.',
        verses: ['psalm 34:18', 'matthew 5:4', 'revelation 21:4', 'psalm 30:5', 'isaiah 53:3'],
      },
      {
        id: 'afraid', emoji: '😨', label: 'Afraid', topic: 'Fear', color: '#9370DB', template: 'bethlehem',
        title: 'When you feel afraid', comfort: 'You are not facing this alone.',
        prayer: 'God, when I am afraid, help me trust You. Go before me and stay beside me. Amen.',
        verses: ['isaiah 41:10', 'psalm 23:4', '2 timothy 1:7', 'psalm 56:3', 'deuteronomy 31:6'],
      },
      {
        id: 'angry', emoji: '😠', label: 'Angry', topic: 'Anger', color: '#CD5C5C', template: 'waters',
        title: 'When you feel angry', comfort: 'Pause here. There is room to be honest.',
        prayer: 'Lord, You see why I am angry. Slow my words, soften my heart and show me what is right. Amen.',
        verses: ['ephesians 4:26', 'proverbs 15:1', 'james 1:19', 'psalm 37:8', 'proverbs 29:11'],
      },
      {
        id: 'hurt', emoji: '💔', label: 'Hurt', topic: 'Hurt', color: '#E88080', template: 'calvary',
        title: 'When you feel hurt', comfort: 'He is gentle with broken hearts.',
        prayer: 'Jesus, You know what it is to be wounded. Bring healing to the places that still hurt. Amen.',
        verses: ['psalm 147:3', 'psalm 34:18', 'isaiah 61:1', 'matthew 11:28', 'revelation 21:4'],
      },
      {
        id: 'lonely', emoji: '🥺', label: 'Lonely', topic: 'Loneliness', color: '#5F9EA0', template: 'bethlehem',
        title: 'When you feel lonely', comfort: 'He has not left you.',
        prayer: 'Father, let me feel how near You are. Lead me to people I can love and be loved by. Amen.',
        verses: ['deuteronomy 31:8', 'psalm 68:6', 'matthew 28:20', 'hebrews 13:5', 'isaiah 43:2'],
      },
      {
        id: 'exhausted', emoji: '😩', label: 'Exhausted', topic: 'Exhaustion', color: '#D2691E', template: 'waters',
        title: 'When you feel exhausted', comfort: 'You are allowed to rest.',
        prayer: 'Lord, I am worn out. Teach me to rest in You and renew my strength for tomorrow. Amen.',
        verses: ['matthew 11:28', 'isaiah 40:31', 'psalm 23:2', 'galatians 6:9', 'mark 6:31'],
      },
      {
        id: 'disappointed', emoji: '😔', label: 'Disappointed', topic: 'Disappointment', color: '#708090', template: 'olive',
        title: 'When you feel disappointed', comfort: 'This is not the end of your story.',
        prayer: 'God, this is not what I hoped for. Help me trust You with what I do not understand. Amen.',
        verses: ['romans 8:28', 'jeremiah 29:11', 'psalm 43:5', 'isaiah 40:31', 'lamentations 3:22'],
      },
    ],
  },
  {
    title: "I'm searching", subtitle: 'Light for uncertain paths', heavy: true,
    emotions: [
      {
        id: 'lost', emoji: '🧭', label: 'Lost', topic: 'Lost', color: '#6E7F80', template: 'bethlehem',
        title: 'When you feel lost', comfort: 'The Shepherd comes looking for His own.',
        prayer: 'Good Shepherd, find me where I am. Light the next step and help me follow You. Amen.',
        verses: ['luke 15:4', 'psalm 119:105', 'proverbs 3:6', 'john 10:14', 'isaiah 42:16'],
      },
      {
        id: 'doubtful', emoji: '🤔', label: 'Doubtful', topic: 'Doubt', color: '#9932CC', template: 'glass',
        title: 'When you have doubts', comfort: 'Honest questions are welcome here.',
        prayer: 'Lord, I believe; help my unbelief. Meet me in my questions and strengthen my faith. Amen.',
        verses: ['mark 9:24', 'hebrews 11:1', 'james 1:6', 'matthew 14:31', 'john 20:27'],
      },
      {
        id: 'rejected', emoji: '😞', label: 'Rejected', topic: 'Rejection', color: '#BC8F8F', template: 'calvary',
        title: 'When you feel rejected', comfort: 'You are chosen and wanted.',
        prayer: 'Father, remind me that I am Yours. Let Your acceptance speak louder than any rejection. Amen.',
        verses: ['psalm 27:10', 'john 15:16', 'isaiah 53:3', '1 peter 2:4', 'ephesians 1:6'],
      },
      {
        id: 'empty', emoji: '😶', label: 'Empty', topic: 'Emptiness', color: '#8F9AA3', template: 'dove',
        title: 'When you feel empty', comfort: 'Come as you are. He fills the hungry.',
        prayer: 'Jesus, Bread of Life, fill what feels empty in me and make me thirsty for You. Amen.',
        verses: ['john 6:35', 'psalm 107:9', 'isaiah 55:2', 'john 10:10', 'psalm 63:1'],
      },
    ],
  },
  {
    title: 'I need', subtitle: 'Ask, and lean on His promises',
    emotions: [
      {
        id: 'strength', emoji: '💪', label: 'Strength', topic: 'Strength', color: '#2E8B57', template: 'royal',
        title: 'When you need strength', comfort: 'His power meets you in weakness.',
        prayer: 'Lord, be my strength where mine runs out. Help me stand firm today. Amen.',
        verses: ['philippians 4:13', 'isaiah 40:29', 'psalm 46:1', 'ephesians 6:10', '2 corinthians 12:9'],
      },
      {
        id: 'peace', emoji: '😌', label: 'Peace', topic: 'Peace', color: '#3BAFA9', template: 'waters',
        title: 'When you need peace', comfort: 'Be still for a moment.',
        prayer: 'Prince of Peace, settle my heart and keep my mind on You. Amen.',
        verses: ['john 14:27', 'philippians 4:7', 'psalm 29:11', 'isaiah 26:3', 'numbers 6:26'],
      },
      {
        id: 'hope', emoji: '✨', label: 'Hope', topic: 'Hope', color: '#DAA520', template: 'heaven',
        title: 'When you need hope', comfort: 'Morning is coming.',
        prayer: 'God of hope, fill me with joy and peace as I trust in You. Amen.',
        verses: ['jeremiah 29:11', 'romans 15:13', 'psalm 62:5', 'isaiah 40:31', 'hebrews 11:1'],
      },
    ],
  },
  {
    title: 'My heart is full', subtitle: 'Words for joy and praise',
    emotions: [
      {
        id: 'happy', emoji: '😊', label: 'Happy', topic: 'Happy', color: '#F2A33A', template: 'heaven',
        title: 'When you feel happy', comfort: 'Enjoy this gift from God.',
        prayer: 'Thank You, Lord, for this joy. Help me share it with someone today. Amen.',
        verses: ['psalm 118:24', 'philippians 4:4', 'nehemiah 8:10', 'psalm 16:11', 'john 15:11'],
      },
      {
        id: 'grateful', emoji: '🙏', label: 'Grateful', topic: 'Grateful', color: '#3CB371', template: 'olive',
        title: 'When you feel grateful', comfort: 'Every good gift comes from Him.',
        prayer: 'Father, thank You for Your goodness to me. Keep my heart thankful in every season. Amen.',
        verses: ['1 thessalonians 5:18', 'psalm 107:1', 'colossians 3:17', 'psalm 100:4', 'ephesians 5:20'],
      },
      {
        id: 'worship', emoji: '🕊️', label: 'Worshipful', topic: 'Worship', color: '#1E90FF', template: 'glass',
        title: 'When you want to worship', comfort: 'Come before Him with a glad heart.',
        prayer: 'Lord, You are worthy of all my praise. Let my whole life honour You. Amen.',
        verses: ['psalm 100:1', 'john 4:24', 'psalm 150:6', 'romans 12:1', 'psalm 95:6'],
      },
    ],
  },
];

export const findEmotion = (id?: string): Emotion =>
  EMOTION_GROUPS.flatMap(group => group.emotions).find(emotion => emotion.id === id) ?? UNSURE;

export const isHeavy = (id: string) =>
  id === UNSURE.id || EMOTION_GROUPS.some(group => group.heavy && group.emotions.some(emotion => emotion.id === id));
