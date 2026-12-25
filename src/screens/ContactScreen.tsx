import React from 'react';
import { Image, Linking, StyleSheet, View } from 'react-native';
import { Card } from '../components/Card';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { useTheme } from '../theme-context';
import { space } from '../theme';

const LINK = 'https://t.me/Ali_SalehX';

// كلمني: the words first, then the photo, then the link itself so it can be
// copied or opened by hand.
export function ContactTool() {
  const { colors } = useTheme();
  const open = () => { Linking.openURL(LINK).catch(() => {}); };

  return (
    <View style={styles.tool}>
      <Card>
        <Text variant="title">كلمني</Text>
        <Text variant="body">لو حابة تقولي حاجة، أو حاجة في التطبيق مضايقاكي، أنا هنا. دوسي على الزر وهنكلم بعض على التليجرام.</Text>
        <Button testID="contact-open" label="افتحي التليجرام" onPress={open} />
      </Card>

      <Image source={require('../../assets/contact.webp')} style={styles.photo} resizeMode="contain" accessibilityLabel="صورة" />

      <Text testID="contact-link" selectable onPress={open} style={[styles.link, { color: colors.accentInk }]}>
        {LINK}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tool: { gap: space.md },
  photo: { width: '100%', height: 320 },
  link: { fontSize: 14, textAlign: 'center', textDecorationLine: 'underline' },
});
