package com.mybasket.datepicker

import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale

/**
 * A calendar day without time or time zone, as the `YYYY-MM-DD` text that crosses the bridge.
 *
 * Always Gregorian, whatever calendar the phone uses (Buddhist, Japanese...): the text that
 * crosses the bridge is ISO 8601. Month is 1 to 12 here, unlike [Calendar] and the Android dialog, which count from 0: the
 * conversion happens only in [DatePickerModule], at the edge with the framework.
 */
data class CalendarDay(val year: Int, val month: Int, val day: Int) {

    fun format(): String = "%04d-%02d-%02d".format(Locale.ROOT, year, month, day)

    /** The last millisecond of this day in the device time zone, so the whole day is selectable. */
    fun endOfDayMillis(): Long =
        GregorianCalendar().apply {
            clear()
            set(year, month - 1, day, END_HOUR, END_MINUTE_OR_SECOND, END_MINUTE_OR_SECOND)
            set(Calendar.MILLISECOND, END_MILLISECOND)
        }.timeInMillis

    companion object {
        private const val END_HOUR = 23
        private const val END_MINUTE_OR_SECOND = 59
        private const val END_MILLISECOND = 999
        private val PATTERN = Regex("""(\d{4})-(\d{2})-(\d{2})""")

        fun today(): CalendarDay =
            GregorianCalendar().let {
                CalendarDay(it.get(Calendar.YEAR), it.get(Calendar.MONTH) + 1, it.get(Calendar.DAY_OF_MONTH))
            }

        /** Returns null when the text is not a real date, such as `2026-02-31`. */
        fun parse(text: String): CalendarDay? {
            val match = PATTERN.matchEntire(text) ?: return null
            val (year, month, day) = match.destructured.toList().map { it.toInt() }
            val isReal = GregorianCalendar().apply {
                clear()
                isLenient = false
                set(year, month - 1, day)
            }.runCatching { timeInMillis }.isSuccess
            return if (isReal) CalendarDay(year, month, day) else null
        }
    }
}
