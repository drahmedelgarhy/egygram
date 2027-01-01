import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'NativeLegal'>;

const CONTENT: Record<
  RootStackParamList['NativeLegal']['page'],
  { title: string; sections: { h: string; p: string }[] }
> = {
  privacy: {
    title: 'سياسة الخصوصية — إيجي غرام',
    sections: [
      {
        h: '1. البيانات التي نجمعها',
        p: 'نجمع فقط البيانات اللازمة لتشغيل حسابك: الاسم، اسم المستخدم، البريد الإلكتروني (عبر Apple أو Google أو البريد)، والمحتوى الذي تختار نشره. ملفات خزنة الذكريات (Vault) محمية بصلاحيات مالك الحساب فقط.',
      },
      {
        h: '2. الكاميرا والموقع التقريبي',
        p: 'يتم الوصول إلى الكاميرا والميكروفون فقط عند استخدامك لاستوديو التصوير، ولا نستخدم موقعك أبداً إلا عند تفعيلك الاختياري لميزة رادار الأشخاص القريبين وبمسافة تقريبية فقط.',
      },
      {
        h: '3. الأمان ومراجعة المحادثات المُبلَّغ عنها',
        p: 'تبقى المحادثات الخاصة محمية ولا تُراجع في الوضع الطبيعي. فقط عند تقديم أحد طرفي المحادثة بلاغاً رسمياً عن تهديد أو ابتزاز أو احتيال أو تحرش، يحق لفريق الأمان مراجعة المحادثة المُبلَّغ عنها بالكامل للتحقق وحماية المستخدمين أو الامتثال للقانون، مع توثيق كل مراجعة في سجل التدقيق الأمني.',
      },
      {
        h: '4. حذف الحساب نهائياً',
        p: 'يحق لك حذف حسابك وبياناتك نهائياً في أي لحظة من الإعدادات ← حذف الحساب وبياناتي نهائياً.',
      },
    ],
  },
  terms: {
    title: 'شروط الاستخدام والمحتوى',
    sections: [
      {
        h: '1. معايير المجتمع',
        p: 'يُمنع نشر المحتوى المخالف للقانون أو خطاب الكراهية أو انتحال الهوية أو انتهاك حقوق الملكية الفكرية.',
      },
      {
        h: '2. ملكية المحتوى',
        p: 'تحتفظ بملكية كل الصور والفيديوهات والمنشورات التي تنشئها على إيجي غرام، وتمنحنا ترخيص عرضها داخل المنصة فقط.',
      },
    ],
  },
  refund: {
    title: 'سياسة النجوم والمشتريات داخل التطبيق',
    sections: [
      {
        h: '1. الشراء الحصري عبر المتاجر الرسمية',
        p: 'جميع مشتريات نجوم إيجي غرام وباقات ترويج المحتوى تتم حصرياً عبر Apple App Store وGoogle Play Billing بدون أي بوابات دفع خارجية.',
      },
      {
        h: '2. الاسترجاع والاستعادة',
        p: 'تخضع طلبات الاسترجاع لسياسات Apple App Store وGoogle Play الرسمية، ويمكنك استعادة مشترياتك في أي وقت من صفحة المحفظة.',
      },
    ],
  },
  contact: {
    title: 'الدعم الفني والتواصل',
    sections: [
      {
        h: 'فريق دعم إيجي غرام',
        p: 'للدعم الفني، الإبلاغ عن المخالفات، أو الاستفسارات التجارية:\nالبريد الرسمي: support@egygram.com\nالموقع الرسمي: https://egygram.com',
      },
    ],
  },
  about: {
    title: 'عن إيجي غرام (Egygram)',
    sections: [
      {
        h: 'تطبيق إيجي غرام الأصلي v1.0.0',
        p: 'منصة تواصل اجتماعي عربية عالمية أصلية تضم الخلاصة، مقاطع كليبس (Clips 9:16)، القصص التفاعلية، القنوات والمجموعات اللحظية، رادار القريبين، استوديو كاميرا بـ 112 فلتر مجاني، وخزنة «أنا فقط / Only Me» بـ Face ID.',
      },
    ],
  },
};

export const NativeLegalScreen: React.FC<Props> = ({ route }) => {
  const { colors } = useApp();
  const doc = CONTENT[route.params.page];

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{doc.title}</Text>
        {doc.sections.map((s) => (
          <View
            key={s.h}
            style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}
          >
            <Text style={[styles.heading, { color: colors.textPrimary }]}>{s.h}</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>{s.p}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 12, paddingBottom: 36 },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 6 },
  heading: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 14, lineHeight: 22 },
});
