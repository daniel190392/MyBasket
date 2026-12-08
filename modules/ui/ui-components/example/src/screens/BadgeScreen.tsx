import React from 'react';
import { ScrollView } from 'react-native';

import { PBadge } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

export const BadgeScreen = () => (
  <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <ShowcaseSection title="Danger">
      <PBadge title="Danger" variant="danger" icon="alertTriangle" />
    </ShowcaseSection>
    <ShowcaseSection title="Warning">
      <PBadge title="Warning" variant="warning" icon="clock" />
    </ShowcaseSection>
    <ShowcaseSection title="Neutral">
      <PBadge title="Neutral" />
    </ShowcaseSection>
  </ScrollView>
);
