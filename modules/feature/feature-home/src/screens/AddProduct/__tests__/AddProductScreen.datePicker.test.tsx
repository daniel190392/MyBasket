import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { latestExpirationDate } from '../../../domain/product/expiration';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { createFakeDatePicker } from '../../../testing/FakeDatePicker';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { AddProductScreen } from '../AddProductScreen';

import type { DatePicker } from '../../../ports/DatePicker';

const DATE_FIELD_LABEL = 'Fecha de caducidad, obligatorio, día, mes y año';
const CALENDAR_BUTTON_LABEL = 'Abrir calendario';

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

function renderForm(datePicker?: DatePicker) {
  return render(
    <ProductsProvider repository={new InMemoryProductRepository()}>
      <AddProductScreen onProductAdded={() => {}} datePicker={datePicker} />
    </ProductsProvider>
  );
}

describe('AddProductScreen date picker', () => {
  it('has no calendar button when the host gives no calendar', () => {
    const { queryByLabelText } = renderForm();

    expect(queryByLabelText(CALENDAR_BUTTON_LABEL)).toBeNull();
  });

  it('fills the field as DD/MM/YYYY with the chosen day', async () => {
    const { getByLabelText } = renderForm(createFakeDatePicker('2027-03-15'));

    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    await waitFor(() =>
      expect(getByLabelText(DATE_FIELD_LABEL).props.value).toBe('15/03/2027')
    );
  });

  it('opens on the typed date, limited to today plus ten years', async () => {
    const datePicker = createFakeDatePicker('2027-03-15');
    const { getByLabelText } = renderForm(datePicker);

    fireEvent.changeText(getByLabelText(DATE_FIELD_LABEL), '01062027');
    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    await waitFor(() => expect(datePicker.requests).toHaveLength(1));
    expect(datePicker.requests[0]).toEqual({
      initialDate: '2027-06-01',
      maxDate: latestExpirationDate(new Date()),
    });
  });

  it('opens on today when the field is empty or the date is incomplete', async () => {
    const datePicker = createFakeDatePicker(null);
    const { getByLabelText } = renderForm(datePicker);

    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));
    await waitFor(() => expect(datePicker.requests).toHaveLength(1));

    fireEvent.changeText(getByLabelText(DATE_FIELD_LABEL), '0106');
    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));
    await waitFor(() => expect(datePicker.requests).toHaveLength(2));
    expect(datePicker.requests[0].initialDate).toBeUndefined();
    expect(datePicker.requests[1].initialDate).toBeUndefined();
  });

  it('keeps the value when the calendar is closed without choosing', async () => {
    const datePicker = createFakeDatePicker(null);
    const { getByLabelText } = renderForm(datePicker);

    fireEvent.changeText(getByLabelText(DATE_FIELD_LABEL), '01062027');
    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    await waitFor(() => expect(datePicker.requests).toHaveLength(1));
    expect(getByLabelText(DATE_FIELD_LABEL).props.value).toBe('01/06/2027');
  });

  it('keeps the form usable when the calendar cannot be opened', async () => {
    const failing: DatePicker = {
      pick: jest.fn().mockRejectedValue(new Error('no-activity')),
    };
    const { getByLabelText } = renderForm(failing);

    fireEvent.changeText(getByLabelText(DATE_FIELD_LABEL), '01062027');
    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    await waitFor(() => expect(failing.pick).toHaveBeenCalled());
    expect(getByLabelText(DATE_FIELD_LABEL).props.value).toBe('01/06/2027');
    fireEvent.changeText(getByLabelText(DATE_FIELD_LABEL), '02062027');
    expect(getByLabelText(DATE_FIELD_LABEL).props.value).toBe('02/06/2027');
  });

  it('shows the expiry warning for a past day chosen in the calendar', async () => {
    const { getByLabelText, findByText } = renderForm(
      createFakeDatePicker(daysFromToday(-3))
    );

    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    expect(await findByText(/Este producto ya está caducado/)).toBeTruthy();
  });

  it('shows the warning for today chosen in the calendar', async () => {
    const { getByLabelText, findByText } = renderForm(
      createFakeDatePicker(daysFromToday(0))
    );

    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    expect(await findByText(/Este producto caduca hoy/)).toBeTruthy();
  });

  it('clears the date error when a day is chosen', async () => {
    const { getByLabelText, getByText, queryByText } = renderForm(
      createFakeDatePicker(daysFromToday(30))
    );

    fireEvent.press(getByText('Añadir a la despensa'));
    await waitFor(() =>
      expect(queryByText('Escribe una fecha válida')).toBeTruthy()
    );
    fireEvent.press(getByLabelText(CALENDAR_BUTTON_LABEL));

    // A boolean: printing a found element on a failed try takes long enough
    // to run out the time of `waitFor` on a busy machine.
    await waitFor(() =>
      expect(queryByText('Escribe una fecha válida') === null).toBe(true)
    );
  });
});
