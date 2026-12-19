package com.mybasket.datepicker

import android.app.DatePickerDialog
import android.content.Context
import android.content.res.Configuration
import android.view.ContextThemeWrapper
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import java.util.Locale

/**
 * Shows the framework [DatePickerDialog], in Spanish whatever the language of the phone.
 *
 * Every call ends: with the day, with null when the user cancels, or with a rejection. At most one
 * dialog exists, and it is closed with its screen so a recreated Activity never leaves a call
 * waiting.
 */
class DatePickerModule(reactContext: ReactApplicationContext) :
    NativeDatePickerSpec(reactContext), LifecycleEventListener {

    // Only touched on the UI thread.
    private var openDialog: DatePickerDialog? = null

    init {
        reactContext.addLifecycleEventListener(this)
    }

    override fun pick(initialDate: String?, maxDate: String?, promise: Promise) {
        val initial = if (initialDate == null) CalendarDay.today() else CalendarDay.parse(initialDate)
        val max = maxDate?.let { CalendarDay.parse(it) }
        if (initial == null || (maxDate != null && max == null)) {
            promise.reject(ERROR_INVALID_DATE, "initialDate and maxDate must be real YYYY-MM-DD dates")
            return
        }
        UiThreadUtil.runOnUiThread { show(initial, max, promise) }
    }

    private fun show(initial: CalendarDay, max: CalendarDay?, promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null || activity.isFinishing) {
            promise.reject(ERROR_NO_ACTIVITY, "There is no screen to show the calendar on")
            return
        }
        if (openDialog != null) {
            promise.reject(ERROR_ALREADY_OPEN, "A calendar is already open")
            return
        }

        var chosen: CalendarDay? = null
        val localized = spanishConfiguration(activity)
        val dialog = DatePickerDialog(
            localizedContext(activity, localized),
            { _, year, monthIndex, day -> chosen = CalendarDay(year, monthIndex + 1, day) },
            initial.year,
            initial.month - 1,
            initial.day
        )
        // The header takes its language from the process, not from the context: tell it.
        dialog.datePicker.dispatchConfigurationChanged(localized)
        max?.let { dialog.datePicker.maxDate = it.endOfDayMillis() }
        // Runs for confirm, cancel, back, a tap outside and dismiss() alike, so the call always
        // ends and the slot is freed here and nowhere else.
        dialog.setOnDismissListener {
            openDialog = null
            promise.resolve(chosen?.format())
        }
        openDialog = dialog
        try {
            dialog.show()
        } catch (error: RuntimeException) {
            // For example the window is already gone. Without this the call would wait forever
            // and the slot would stay taken.
            openDialog = null
            promise.reject(ERROR_NO_ACTIVITY, "The calendar could not be shown", error)
        }
    }

    private fun spanishConfiguration(base: Context) =
        Configuration(base.resources.configuration).apply { setLocale(SPANISH) }

    // The dialog reads its texts from the context it is built with, not from the app.
    private fun localizedContext(base: Context, configuration: Configuration): Context =
        ContextThemeWrapper(base, 0).also { it.applyOverrideConfiguration(configuration) }

    // Already on the UI thread. Closing here, and not on a later message, is what keeps the
    // window from outliving its Activity.
    override fun onHostDestroy() {
        openDialog?.dismiss()
    }

    override fun invalidate() {
        reactApplicationContext.removeLifecycleEventListener(this)
        UiThreadUtil.runOnUiThread { openDialog?.dismiss() }
        super.invalidate()
    }

    override fun onHostResume() = Unit

    override fun onHostPause() = Unit

    companion object {
        const val NAME = NativeDatePickerSpec.NAME

        private val SPANISH = Locale("es", "ES")
        private const val ERROR_NO_ACTIVITY = "no-activity"
        private const val ERROR_ALREADY_OPEN = "already-open"
        private const val ERROR_INVALID_DATE = "invalid-date"
    }
}
