import React, { useState } from 'react';
import { ScrollView } from 'react-native';

import { PDateField } from '../../../src';

import { ShowcaseSection } from './ShowcaseSection';
import { showcaseStyles as styles } from './showcaseStyles';

import type { DateFormat, PickerRequest } from '../../../src';

const PLACEHOLDERS: Record<DateFormat, string> = {
  'DD/MM/YYYY': 'DD/MM/AAAA',
  'MM/DD/YYYY': 'MM/DD/AAAA',
  'YYYY-MM-DD': 'AAAA-MM-DD',
};
const FORMATS = Object.keys(PLACEHOLDERS) as DateFormat[];
const INVALID_DATE_ERROR = 'Escribe una fecha válida';
// Stands in for the system picker, which lives in another module.
const FAKE_PICKED_DATE = '2027-03-05';
const FAKE_PICKER_DELAY_MS = 400;
const MAX_DATE = '2036-12-18';

const fakePicker = (request: PickerRequest) =>
  new Promise<string | null>((resolve) =>
    setTimeout(
      () => resolve(request.initialDate ?? FAKE_PICKED_DATE),
      FAKE_PICKER_DELAY_MS
    )
  );

// Keeps what a screen would: the text and the date the field reports.
function useDateText(initialText = '', initialDate: string | null = null) {
  const [text, setText] = useState(initialText);
  const [date, setDate] = useState<string | null>(initialDate);
  return {
    text,
    date,
    onChange: (nextText: string, nextDate: string | null) => {
      setText(nextText);
      setDate(nextDate);
    },
  };
}

export const DateFieldScreen = () => {
  const formats = [useDateText(), useDateText(), useDateText()];
  const filled = useDateText('31/12/2027', '2027-12-31');
  const invalid = useDateText('31/02/2027');
  const limited = useDateText();
  const withoutIcon = useDateText();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {FORMATS.map((format, index) => (
        <ShowcaseSection key={format} title={`Format ${format}`}>
          <PDateField
            label="Fecha de caducidad"
            format={format}
            placeholder={PLACEHOLDERS[format]}
            value={formats[index].text}
            onChange={formats[index].onChange}
            openPicker={fakePicker}
            pickerAccessibilityLabel="Abrir calendario"
          />
        </ShowcaseSection>
      ))}

      <ShowcaseSection title="Filled">
        <PDateField
          label="Fecha de caducidad"
          format="DD/MM/YYYY"
          placeholder={PLACEHOLDERS['DD/MM/YYYY']}
          value={filled.text}
          onChange={filled.onChange}
          openPicker={fakePicker}
          pickerAccessibilityLabel="Abrir calendario"
        />
      </ShowcaseSection>

      <ShowcaseSection title="With error (the screen decides)">
        <PDateField
          label="Fecha de caducidad"
          format="DD/MM/YYYY"
          placeholder={PLACEHOLDERS['DD/MM/YYYY']}
          value={invalid.text}
          onChange={invalid.onChange}
          error={invalid.date === null ? INVALID_DATE_ERROR : undefined}
          openPicker={fakePicker}
          pickerAccessibilityLabel="Abrir calendario"
        />
      </ShowcaseSection>

      <ShowcaseSection title="Disabled">
        <PDateField
          label="Fecha de caducidad"
          format="DD/MM/YYYY"
          placeholder={PLACEHOLDERS['DD/MM/YYYY']}
          value="31/12/2027"
          onChange={() => undefined}
          disabled
          openPicker={fakePicker}
          pickerAccessibilityLabel="Abrir calendario"
        />
      </ShowcaseSection>

      <ShowcaseSection title="Without picker (no icon)">
        <PDateField
          label="Fecha de caducidad"
          format="DD/MM/YYYY"
          placeholder={PLACEHOLDERS['DD/MM/YYYY']}
          value={withoutIcon.text}
          onChange={withoutIcon.onChange}
        />
      </ShowcaseSection>

      <ShowcaseSection title={`Maximum date ${MAX_DATE}`}>
        <PDateField
          label="Fecha de caducidad"
          format="DD/MM/YYYY"
          placeholder={PLACEHOLDERS['DD/MM/YYYY']}
          value={limited.text}
          onChange={limited.onChange}
          maxDate={MAX_DATE}
          error={
            limited.text !== '' && limited.date === null
              ? INVALID_DATE_ERROR
              : undefined
          }
          openPicker={fakePicker}
          pickerAccessibilityLabel="Abrir calendario"
        />
      </ShowcaseSection>
    </ScrollView>
  );
};
