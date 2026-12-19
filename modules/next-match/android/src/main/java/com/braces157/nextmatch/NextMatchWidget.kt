package com.braces157.nextmatch

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private fun store(context: Context) = context.getSharedPreferences("next-match", Context.MODE_PRIVATE)

class NextMatchModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NextMatch")
    AsyncFunction("save") { json: String ->
      val context = requireNotNull(appContext.reactContext)
      store(context).edit().putString("matches", json).apply()
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, NextMatchWidget::class.java))
      if (ids.isNotEmpty()) NextMatchWidget().onUpdate(context, manager, ids)
    }
  }
}

class NextMatchWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val view = RemoteViews(context.packageName, R.layout.pbavn_next)
    val intent = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return
    view.setOnClickPendingIntent(R.id.panel, PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE))
    val items = runCatching { JSONArray(store(context).getString("matches", "[]") ?: "[]") }.getOrDefault(JSONArray())
    val now = System.currentTimeMillis()
    val match = (0 until items.length()).mapNotNull { items.optJSONObject(it) }.firstOrNull { it.optLong("at") > now }
    if (match != null) {
      val time = SimpleDateFormat("EEE d MMM · HH:mm", Locale.getDefault()).format(Date(match.getLong("at")))
      val label = if (match.optBoolean("favorite")) "FOLLOWING" else "NEXT MATCH"
      view.setTextViewText(R.id.heading, "PBA HUB   /   " + label)
      view.setTextViewText(R.id.opponents, match.optString("title"))
      view.setTextViewText(R.id.kickoff, match.optString("tour") + "  ·  " + time)
    } else {
      view.setTextViewText(R.id.opponents, "No upcoming match saved")
    }
    manager.updateAppWidget(ids, view)
  }
}
