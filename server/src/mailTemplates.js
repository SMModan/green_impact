function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeLocale(locale) {
  return String(locale || '').toLowerCase() === 'en' ? 'en' : 'ar';
}

function pick(locale, ar, en) {
  return normalizeLocale(locale) === 'en' ? en : ar;
}

export const MAIL_LOGO_CID = 'greenimpact-logo';

function layout({ locale = 'ar', eyebrow, title, intro, bodyHtml, actionUrl, actionLabel, note }) {
  const lang = normalizeLocale(locale);
  const en = lang === 'en';
  const dir = en ? 'ltr' : 'rtl';
  const align = en ? 'left' : 'right';
  const brand = pick(lang, 'الأثر الأخضر', 'GreenImpact');
  const tagline = pick(lang, 'قياس الأثر الاجتماعي والبيئي', 'Social and environmental impact measurement');
  const logoAlt = pick(lang, 'شعار الأثر الأخضر', 'GreenImpact logo');
  const fallback = pick(lang, 'إذا لم يعمل الزر، انسخ هذا الرابط:', 'If the button does not work, copy this link:');
  const footer = pick(
    lang,
    'هذه رسالة آلية من منصة الأثر الأخضر. لا ترد على هذا البريد.',
    'This is an automated message from GreenImpact. Please do not reply to this email.'
  );

  const button = actionUrl ? `
    <tr>
      <td style="padding:8px 32px 28px;text-align:center;">
        <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#00723f;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:12px;">
          ${escapeHtml(actionLabel)}
        </a>
        <div style="margin-top:14px;color:#5d6b64;font-size:12px;line-height:1.6;">
          ${fallback}<br>
          <a href="${escapeHtml(actionUrl)}" style="color:#00723f;word-break:break-all;">${escapeHtml(actionUrl)}</a>
        </div>
      </td>
    </tr>` : '';

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
  <body style="margin:0;padding:0;background:#f3f7f4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1b2420;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f7f4;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #dce5df;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="background:#ffffff;padding:20px 32px;text-align:${align};border-bottom:1px solid #dce5df;">
                <table role="presentation" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="vertical-align:middle;padding-${en ? 'right' : 'left'}:12px;">
                      <img src="cid:${MAIL_LOGO_CID}" alt="${escapeHtml(logoAlt)}" width="56" height="46" style="display:block;border:0;width:56px;height:46px;">
                    </td>
                    <td style="vertical-align:middle;text-align:${align};">
                      <div style="font-size:20px;font-weight:700;color:#00723f;">${brand}</div>
                      <div style="font-size:13px;color:#5d6b64;margin-top:4px;">${tagline}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="height:4px;background:linear-gradient(90deg,#00723f,#1c8a5c 40%,#b8862f);"></td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px;text-align:${align};">
                <div style="display:inline-block;background:#eaf6f0;color:#005c33;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;">
                  ${escapeHtml(eyebrow)}
                </div>
                <h1 style="margin:16px 0 8px;font-size:26px;line-height:1.35;color:#102c25;">${escapeHtml(title)}</h1>
                <p style="margin:0 0 18px;font-size:15px;line-height:1.8;">${escapeHtml(intro)}</p>
                ${bodyHtml || ''}
              </td>
            </tr>
            ${button}
            <tr>
              <td style="padding:0 32px 28px;color:#5d6b64;font-size:13px;line-height:1.7;text-align:${align};">
                ${escapeHtml(note || '')}
              </td>
            </tr>
            <tr>
              <td style="background:#f7faf8;padding:16px 32px;color:#5d6b64;font-size:12px;border-top:1px solid #dce5df;text-align:${align};">
                ${footer}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function messageBox(label, message) {
  return `
    <div style="background:#f7faf8;border:1px solid #dce5df;border-radius:14px;padding:16px 18px;margin:0 0 8px;">
      <div style="font-size:12px;font-weight:700;color:#00723f;margin-bottom:8px;">${escapeHtml(label)}</div>
      <div style="font-size:15px;line-height:1.8;white-space:pre-wrap;">${escapeHtml(message)}</div>
    </div>`;
}

export function organisationReceivedEmail({ firstName, orgName, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const name = firstName || '';
  const subject = pick(lang, 'تم استلام طلب تسجيل الجهة', 'GreenImpact organisation account received');
  const intro = pick(
    lang,
    `مرحباً ${name}، استلمنا طلب تسجيل ${orgName}. سيراجعه مسؤول المنصة، وستصلك رسالة عند الاعتماد أو إذا احتجنا معلومات إضافية.`,
    `Hello ${name}, we received the organisation account request for ${orgName}. A platform administrator will review it and email you when it is approved or if more information is needed.`
  );
  return {
    subject,
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'طلب تسجيل', 'Registration received'),
      title: pick(lang, 'تم استلام طلب الجهة', 'Your organisation request was received'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'صفحة الدخول', 'Sign in'),
      note: pick(lang, 'لا يمكنك تسجيل الدخول قبل اعتماد الحساب.', 'You cannot sign in until the account is approved.')
    })
  };
}

export function organisationInfoRequestEmail({ orgName, message, completeUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `يحتاج مسؤول المنصة إلى معلومات إضافية قبل اعتماد ${orgName}. يرجى استكمال الطلب من الرابط أدناه.`,
    `A platform administrator needs more information before approving ${orgName}. Please complete the request using the link below.`
  );
  return {
    subject: pick(lang, 'مطلوب معلومات إضافية لحساب الجهة', 'GreenImpact needs more information'),
    text: `${intro}\n\n${message}\n\n${completeUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'طلب معلومات', 'Information requested'),
      title: pick(lang, 'نحتاج معلومات إضافية', 'More information is needed'),
      intro,
      bodyHtml: messageBox(pick(lang, 'المعلومات المطلوبة', 'Requested information'), message),
      actionUrl: completeUrl,
      actionLabel: pick(lang, 'استكمال المعلومات', 'Complete information'),
      note: pick(lang, 'بعد إرسال المعلومات سيعاود مسؤول المنصة مراجعة الطلب.', 'After you submit the details, a platform administrator will review the request again.')
    })
  };
}

export function organisationApprovedEmail({ orgName, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم اعتماد حساب ${orgName}. يمكنك الآن تسجيل الدخول واستخدام المنصة.`,
    `Your organisation account for ${orgName} has been approved. You can now sign in and use the platform.`
  );
  return {
    subject: pick(lang, 'تم اعتماد حساب الجهة', 'GreenImpact organisation account approved'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'تم الاعتماد', 'Approved'),
      title: pick(lang, 'تم اعتماد حساب الجهة', 'Your organisation account is approved'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'تسجيل الدخول', 'Sign in'),
      note: pick(lang, 'إذا لم تطلب هذا الحساب، تواصل مع مسؤول المنصة.', 'If you did not request this account, contact the platform administrator.')
    })
  };
}

export function adminRegistrationEmail({ kind, name, email, details, locale }) {
  const lang = normalizeLocale(locale);
  const isProvider = kind === 'provider';
  const isVolunteer = kind === 'volunteer';
  const isInfo = kind === 'info';
  const title = pick(
    lang,
    isInfo ? 'عادت جهة إلى قائمة الانتظار' : isProvider ? 'تسجيل مزوّد خدمة جديد' : isVolunteer ? 'تسجيل متطوع جديد' : 'تسجيل جهة جديدة',
    isInfo ? 'An organisation returned to pending review' : isProvider ? 'New service provider registration' : isVolunteer ? 'New volunteer registration' : 'New organisation registration'
  );
  const intro = pick(
    lang,
    `وصل طلب جديد يحتاج مراجعة مسؤول المنصة: ${name}.`,
    `A new item is waiting for platform admin review: ${name}.`
  );
  return {
    subject: pick(lang, `الأثر الأخضر: ${title}`, `GreenImpact: ${title}`),
    text: `${title}\n\n${name}\n${email || ''}\n${details || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'إشعار المسؤول', 'Admin alert'),
      title,
      intro,
      bodyHtml: messageBox(pick(lang, 'التفاصيل', 'Details'), [name, email, details].filter(Boolean).join('\n')),
      note: pick(lang, 'يظهر هذا الطلب في لوحة الإدارة مع علامة جديد حتى تتم مراجعته.', 'This item is marked as new in the admin portal until it is reviewed.')
    })
  };
}

export function reviewNoticeEmail({ locale, kind, name, details, actionUrl, approved = null, reason = '' }) {
  const lang = normalizeLocale(locale);
  const labels = {
    program: pick(lang, 'برنامج', 'program'),
    project: pick(lang, 'مشروع', 'project'),
    bid: pick(lang, 'عرض', 'bid')
  };
  const item = labels[kind] || pick(lang, 'طلب', 'request');
  const submitted = approved == null;
  const title = submitted
    ? pick(lang, `طلب اعتماد ${item}`, `${item[0].toUpperCase()}${item.slice(1)} awaiting approval`)
    : approved
      ? pick(lang, `تم اعتماد ${item}`, `${item[0].toUpperCase()}${item.slice(1)} approved`)
      : pick(lang, `لم يتم اعتماد ${item}`, `${item[0].toUpperCase()}${item.slice(1)} not approved`);
  const intro = submitted
    ? pick(lang, `وصل ${item} جديد يحتاج مراجعة: ${name}.`, `A new ${item} is waiting for review: ${name}.`)
    : approved
      ? pick(lang, `تم اعتماد ${item}: ${name}.`, `Your ${item} has been approved: ${name}.`)
      : pick(lang, `لم يتم اعتماد ${item}: ${name}.`, `Your ${item} was not approved: ${name}.`);
  return {
    subject: pick(lang, `الأثر الأخضر: ${title}`, `GreenImpact: ${title}`),
    text: `${intro}\n\n${details || ''}${reason ? `\n${reason}` : ''}\n\n${actionUrl || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, submitted ? 'بانتظار المراجعة' : approved ? 'تم الاعتماد' : 'نتيجة المراجعة', submitted ? 'Awaiting review' : approved ? 'Approved' : 'Review result'),
      title,
      intro,
      bodyHtml: messageBox(pick(lang, 'التفاصيل', 'Details'), [name, details, reason].filter(Boolean).join('\n')),
      actionUrl,
      actionLabel: pick(lang, 'فتح التفاصيل', 'Open details'),
      note: pick(lang, 'تظهر العناصر المعتمدة على الموقع بعد موافقة مسؤول المنصة.', 'Approved items appear on the website after platform admin approval.')
    })
  };
}

export function providerReceivedEmail({ firstName, providerName, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const name = firstName || '';
  const intro = pick(
    lang,
    `مرحباً ${name}، استلمنا طلب تسجيل ${providerName}. سيراجعه مسؤول المنصة، وستصلك رسالة عند الاعتماد أو إذا احتجنا معلومات إضافية.`,
    `Hello ${name}, we received the service provider application for ${providerName}. A platform administrator will review it and email you when it is approved or if more information is needed.`
  );
  return {
    subject: pick(lang, 'تم استلام طلب تسجيل مزوّد الخدمة', 'GreenImpact provider application received'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'طلب تسجيل', 'Registration received'),
      title: pick(lang, 'تم استلام طلب مزوّد الخدمة', 'Your provider application was received'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'صفحة الدخول', 'Sign in'),
      note: pick(lang, 'لا يمكنك تسجيل الدخول قبل اعتماد الحساب.', 'You cannot sign in until the account is approved.')
    })
  };
}

export function providerInfoRequestEmail({ providerName, message, completeUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `يحتاج مسؤول المنصة إلى معلومات إضافية قبل اعتماد ${providerName}. يرجى استكمال الطلب من الرابط أدناه.`,
    `A platform administrator needs more information before approving ${providerName}. Please complete the request using the link below.`
  );
  return {
    subject: pick(lang, 'مطلوب معلومات إضافية لحساب مزوّد الخدمة', 'GreenImpact needs more provider information'),
    text: `${intro}\n\n${message}\n\n${completeUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'طلب معلومات', 'Information requested'),
      title: pick(lang, 'نحتاج معلومات إضافية', 'More information is needed'),
      intro,
      bodyHtml: messageBox(pick(lang, 'المعلومات المطلوبة', 'Requested information'), message),
      actionUrl: completeUrl,
      actionLabel: pick(lang, 'استكمال المعلومات', 'Complete information'),
      note: pick(lang, 'بعد إرسال المعلومات سيعاود مسؤول المنصة مراجعة الطلب.', 'After you submit the details, a platform administrator will review the request again.')
    })
  };
}

export function providerApprovedEmail({ providerName, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم اعتماد حساب مزوّد الخدمة ${providerName}. يمكنك الآن تسجيل الدخول واستخدام المنصة.`,
    `Your service provider account for ${providerName} has been approved. You can now sign in and use the platform.`
  );
  return {
    subject: pick(lang, 'تم اعتماد حساب مزوّد الخدمة', 'GreenImpact provider account approved'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'تم الاعتماد', 'Approved'),
      title: pick(lang, 'تم اعتماد حساب مزوّد الخدمة', 'Your provider account is approved'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'تسجيل الدخول', 'Sign in'),
      note: pick(lang, 'إذا لم تطلب هذا الحساب، تواصل مع مسؤول المنصة.', 'If you did not request this account, contact the platform administrator.')
    })
  };
}

export function providerRejectedEmail({ providerName, reason, locale, actionUrl }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `راجع مسؤول المنصة طلب توثيق ${providerName} ولم يتم اعتماد الحساب.`,
    `A platform administrator reviewed the verification request for ${providerName} and did not approve the account.`
  );
  return {
    subject: pick(lang, 'لم يتم اعتماد حساب مزوّد الخدمة', 'GreenImpact provider account not approved'),
    text: `${intro}\n\n${pick(lang, 'السبب', 'Reason')}: ${reason}\n\n${actionUrl || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'نتيجة المراجعة', 'Review result'),
      title: pick(lang, 'لم يتم اعتماد حساب مزوّد الخدمة', 'Your provider account was not approved'),
      intro,
      bodyHtml: messageBox(pick(lang, 'سبب القرار', 'Reason'), reason),
      actionUrl,
      actionLabel: pick(lang, 'فتح الملف', 'Open profile'),
      note: pick(lang, 'يمكنك تحديث البيانات والتراخيص ثم إعادة الإرسال للمراجعة.', 'You can update your details and licences, then submit again for review.')
    })
  };
}

export function organisationActivatedEmail({ orgName, reason, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم تفعيل حساب ${orgName}. يمكنك الآن تسجيل الدخول واستخدام المنصة.`,
    `The organisation account for ${orgName} has been activated. You can now sign in and use the platform.`
  );
  return {
    subject: pick(lang, 'تم تفعيل حساب الجهة', 'GreenImpact organisation account activated'),
    text: `${intro}\n\n${pick(lang, 'ملاحظة', 'Comment')}: ${reason}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'الحساب مفعّل', 'Account activated'),
      title: pick(lang, 'تم تفعيل حساب الجهة', 'Your organisation account is activated'),
      intro,
      bodyHtml: messageBox(pick(lang, 'ملاحظة التفعيل', 'Activation comment'), reason),
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'تسجيل الدخول', 'Sign in'),
      note: pick(lang, 'إذا كان لديك استفسار، تواصل مع مسؤول المنصة.', 'If you have a question, contact the platform administrator.')
    })
  };
}

export function organisationSuspendedEmail({ orgName, reason, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم إيقاف حساب ${orgName}. لا يمكن تسجيل الدخول إلى المنصة حتى يعيد مسؤول المنصة تفعيل الحساب.`,
    `The organisation account for ${orgName} has been suspended. You cannot sign in until a platform administrator activates the account again.`
  );
  return {
    subject: pick(lang, 'تم إيقاف حساب الجهة', 'GreenImpact organisation account suspended'),
    text: `${intro}\n\n${pick(lang, 'السبب', 'Reason')}: ${reason}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'الحساب موقوف', 'Account suspended'),
      title: pick(lang, 'تم إيقاف حساب الجهة', 'Your organisation account is suspended'),
      intro,
      bodyHtml: messageBox(pick(lang, 'سبب الإيقاف', 'Reason for suspension'), reason),
      note: pick(lang, 'إذا كان لديك استفسار، تواصل مع مسؤول المنصة.', 'If you have a question, contact the platform administrator.')
    })
  };
}

export function volunteerReceivedEmail({ firstName, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const name = firstName || '';
  const intro = pick(
    lang,
    `مرحباً ${name}، استلمنا طلب تسجيل حساب المتطوع. سيراجعه مسؤول المنصة، وستصلك رسالة عند الاعتماد أو إذا احتجنا معلومات إضافية.`,
    `Hello ${name}, we received your volunteer account request. A platform administrator will review it and email you when it is approved or if more information is needed.`
  );
  return {
    subject: pick(lang, 'تم استلام طلب تسجيل المتطوع', 'GreenImpact volunteer account received'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'طلب تسجيل', 'Registration received'),
      title: pick(lang, 'تم استلام طلب المتطوع', 'Your volunteer request was received'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'صفحة الدخول', 'Sign in'),
      note: pick(lang, 'لا يمكنك تسجيل الدخول قبل اعتماد الحساب.', 'You cannot sign in until the account is approved.')
    })
  };
}

export function volunteerInfoRequestEmail({ volunteerName, message, completeUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `يحتاج مسؤول المنصة إلى معلومات إضافية قبل اعتماد حساب ${volunteerName}. يرجى استكمال الطلب من الرابط أدناه.`,
    `A platform administrator needs more information before approving ${volunteerName}. Please complete the request using the link below.`
  );
  return {
    subject: pick(lang, 'مطلوب معلومات إضافية لحساب المتطوع', 'GreenImpact needs more volunteer information'),
    text: `${intro}\n\n${message}\n\n${completeUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'طلب معلومات', 'Information requested'),
      title: pick(lang, 'نحتاج معلومات إضافية', 'More information is needed'),
      intro,
      bodyHtml: messageBox(pick(lang, 'المعلومات المطلوبة', 'Requested information'), message),
      actionUrl: completeUrl,
      actionLabel: pick(lang, 'استكمال المعلومات', 'Complete information'),
      note: pick(lang, 'بعد إرسال المعلومات سيعاود مسؤول المنصة مراجعة الطلب.', 'After you submit the details, a platform administrator will review the request again.')
    })
  };
}

export function volunteerApprovedEmail({ volunteerName, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم اعتماد حساب المتطوع ${volunteerName}. يمكنك الآن تسجيل الدخول وإبداء الاهتمام بفرص التطوع.`,
    `Your volunteer account for ${volunteerName} has been approved. You can now sign in and submit interest in volunteer work.`
  );
  return {
    subject: pick(lang, 'تم اعتماد حساب المتطوع', 'GreenImpact volunteer account approved'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'تم الاعتماد', 'Approved'),
      title: pick(lang, 'تم اعتماد حساب المتطوع', 'Your volunteer account is approved'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'تسجيل الدخول', 'Sign in'),
      note: pick(lang, 'إذا لم تطلب هذا الحساب، تواصل مع مسؤول المنصة.', 'If you did not request this account, contact the platform administrator.')
    })
  };
}

export function volunteerRejectedEmail({ volunteerName, reason, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `راجع مسؤول المنصة طلب ${volunteerName} ولم يتم اعتماد حساب المتطوع.`,
    `A platform administrator reviewed the request for ${volunteerName} and did not approve the volunteer account.`
  );
  return {
    subject: pick(lang, 'لم يتم اعتماد حساب المتطوع', 'GreenImpact volunteer account not approved'),
    text: `${intro}\n\n${pick(lang, 'السبب', 'Reason')}: ${reason}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'نتيجة المراجعة', 'Review result'),
      title: pick(lang, 'لم يتم اعتماد حساب المتطوع', 'Your volunteer account was not approved'),
      intro,
      bodyHtml: messageBox(pick(lang, 'سبب القرار', 'Reason'), reason),
      note: pick(lang, 'إذا كان لديك استفسار، تواصل مع مسؤول المنصة.', 'If you have a question, contact the platform administrator.')
    })
  };
}

export function volunteerWorkGrantedEmail({ volunteerName, workTitle, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم منح ${volunteerName} العمل التطوعي: ${workTitle}. سجّل الدخول لتقديم العمل مع الوقت.`,
    `${volunteerName} has been granted volunteer work: ${workTitle}. Sign in to submit the work with a timestamp.`
  );
  return {
    subject: pick(lang, 'تم منحك عملاً تطوعياً', 'GreenImpact volunteer work granted'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'عمل ممنوح', 'Work granted'),
      title: pick(lang, 'تم منحك فرصة تطوع', 'Volunteer work granted'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'فتح بوابة المتطوع', 'Open volunteer portal'),
      note: pick(lang, 'بعد إنجاز العمل قدّمه مع الوقت ليتم الاعتراف به.', 'After completing the work, submit it with a timestamp so it can be recognised.')
    })
  };
}

export function volunteerRecognitionEmail({ volunteerName, title, hours, loginUrl, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `تم الاعتراف بعمل ${volunteerName}: ${title}${hours ? ` · ${hours} ساعة` : ''}.`,
    `${volunteerName} has been recognised for: ${title}${hours ? ` · ${hours} hours` : ''}.`
  );
  return {
    subject: pick(lang, 'تم الاعتراف بعملك التطوعي', 'GreenImpact volunteer recognition'),
    text: `${intro}\n\n${loginUrl}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'اعتراف', 'Recognition'),
      title: pick(lang, 'تم الاعتراف بعملك التطوعي', 'Your volunteer work is recognised'),
      intro,
      actionUrl: loginUrl,
      actionLabel: pick(lang, 'عرض الاعتراف', 'View recognition'),
      note: pick(lang, 'يمكنك مراجعة شهادات الاعتراف من بوابة المتطوع.', 'You can review recognition records in the volunteer portal.')
    })
  };
}

export function organisationRejectedEmail({ orgName, reason, locale }) {
  const lang = normalizeLocale(locale);
  const intro = pick(
    lang,
    `راجع مسؤول المنصة طلب ${orgName} ولم يتم اعتماد الحساب.`,
    `A platform administrator reviewed the request for ${orgName} and did not approve the account.`
  );
  return {
    subject: pick(lang, 'لم يتم اعتماد حساب الجهة', 'GreenImpact organisation account not approved'),
    text: `${intro}\n\n${pick(lang, 'السبب', 'Reason')}: ${reason}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'نتيجة المراجعة', 'Review result'),
      title: pick(lang, 'لم يتم اعتماد حساب الجهة', 'Your organisation account was not approved'),
      intro,
      bodyHtml: messageBox(pick(lang, 'سبب القرار', 'Reason'), reason),
      note: pick(lang, 'إذا كان لديك استفسار، تواصل مع مسؤول المنصة.', 'If you have a question, contact the platform administrator.')
    })
  };
}

function formatDay(value) {
  if (!value) return '—';
  return String(value).slice(0, 10);
}

function formatMoney(value, locale) {
  const amount = Number(value || 0);
  return `${amount.toLocaleString(normalizeLocale(locale) === 'en' ? 'en-SA' : 'ar-SA')} SAR`;
}

function statusLabel(locale, value) {
  const lang = normalizeLocale(locale);
  const labels = {
    pending: pick(lang, 'قيد الانتظار', 'Pending'),
    submitted: pick(lang, 'مُرسل', 'Submitted'),
    accepted: pick(lang, 'مقبول', 'Accepted'),
    returned: pick(lang, 'معاد', 'Returned'),
    invoiced: pick(lang, 'مفوتر', 'Invoiced'),
    paid: pick(lang, 'مدفوع', 'Paid'),
    open: pick(lang, 'مفتوحة', 'Open'),
    in_progress: pick(lang, 'قيد التنفيذ', 'In progress'),
    done: pick(lang, 'مكتملة', 'Done'),
    cancelled: pick(lang, 'ملغاة', 'Cancelled'),
    completed: pick(lang, 'مكتمل', 'Completed'),
    active: pick(lang, 'نشط', 'Active'),
    on_hold: pick(lang, 'موقوف', 'On hold')
  };
  return labels[value] || value || '—';
}

function isImagePath(filePath) {
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(String(filePath || ''));
}

function detailTable(headers, rows) {
  if (!rows.length) return '';
  const head = headers.map((cell) => `<th style="padding:8px 10px;border-bottom:1px solid #dce5df;font-size:12px;color:#5d6b64;text-align:inherit;">${escapeHtml(cell)}</th>`).join('');
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td style="padding:8px 10px;border-bottom:1px solid #eef3f0;font-size:13px;line-height:1.5;">${escapeHtml(cell)}</td>`).join('')}</tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:0 0 12px;"><tr>${head}</tr>${body}</table>`;
}

export function projectCompletedEmail({ locale, project, organisation, provider, milestones = [], tasks = [], images = [], actionUrl, galleryUrl }) {
  const lang = normalizeLocale(locale);
  const projectName = pick(lang, project.name_ar || project.name_en, project.name_en || project.name_ar) || project.code || project.id;
  const orgName = pick(lang, organisation?.name_ar || organisation?.name_en, organisation?.name_en || organisation?.name_ar) || '—';
  const providerName = pick(lang, provider?.name_ar || provider?.name_en, provider?.name_en || provider?.name_ar) || pick(lang, 'غير محدد', 'Not assigned');
  const title = pick(lang, 'اكتمل المشروع', 'Project completed');
  const intro = pick(
    lang,
    `اكتمل المشروع ${projectName}. فيما يلي تفاصيل الإنجاز والمراحل والمهام وصور الأدلة.`,
    `${projectName} is now complete. This notice includes the delivery summary, milestones, tasks, and evidence photos.`
  );
  const summaryLines = [
    `${pick(lang, 'رمز المشروع', 'Project code')}: ${project.code || project.id}`,
    `${pick(lang, 'المشروع', 'Project')}: ${projectName}`,
    `${pick(lang, 'الجهة', 'Organisation')}: ${orgName}`,
    `${pick(lang, 'مزوّد الخدمة', 'Service provider')}: ${providerName}`,
    `${pick(lang, 'المدينة', 'City')}: ${project.city || '—'}`,
    `${pick(lang, 'الميزانية', 'Budget')}: ${formatMoney(project.budget_sar, lang)}`,
    `${pick(lang, 'تاريخ البدء', 'Start date')}: ${formatDay(project.start_date)}`,
    `${pick(lang, 'تاريخ الانتهاء', 'End date')}: ${formatDay(project.end_date)}`,
    `${pick(lang, 'الحالة', 'Status')}: ${statusLabel(lang, 'completed')}`
  ];
  const milestoneRows = milestones.map((item) => [
    pick(lang, item.title_ar || item.title_en, item.title_en || item.title_ar) || '—',
    formatDay(item.due_date),
    formatMoney(item.amount_sar, lang),
    statusLabel(lang, item.status)
  ]);
  const taskRows = tasks.map((item) => [
    item.title || '—',
    item.owner_role === 'provider' ? pick(lang, 'المزوّد', 'Provider') : item.owner_role === 'org' ? pick(lang, 'الجهة', 'Organisation') : '—',
    formatDay(item.due_date || item.end_date),
    statusLabel(lang, item.status)
  ]);
  const milestoneText = milestoneRows.length
    ? milestoneRows.map((row) => `- ${row.join(' · ')}`).join('\n')
    : pick(lang, 'لا توجد مراحل مسجّلة.', 'No milestones recorded.');
  const taskText = taskRows.length
    ? taskRows.map((row) => `- ${row.join(' · ')}`).join('\n')
    : pick(lang, 'لا توجد مهام مسجّلة.', 'No tasks recorded.');
  const imageText = images.length
    ? images.map((item) => `- ${item.title || pick(lang, 'صورة', 'Photo')}: ${item.url}`).join('\n')
    : pick(lang, 'لا توجد صور أدلة.', 'No evidence photos.');
  const imageHtml = images.length
    ? images.map((item) => {
      const caption = escapeHtml(item.title || pick(lang, 'صورة الدليل', 'Evidence photo'));
      const url = escapeHtml(item.url);
      if (isImagePath(item.file_path || item.url)) {
        return `<div style="margin:0 0 14px;">
          <a href="${url}" style="display:block;">
            <img src="${url}" alt="${caption}" width="536" style="display:block;width:100%;max-width:536px;height:auto;border-radius:12px;border:1px solid #dce5df;" />
          </a>
          <div style="margin-top:6px;font-size:12px;color:#5d6b64;">${caption}</div>
        </div>`;
      }
      return `<div style="margin:0 0 8px;"><a href="${url}" style="color:#00723f;">${caption}</a></div>`;
    }).join('')
    : `<p style="margin:0;font-size:14px;color:#5d6b64;">${escapeHtml(pick(lang, 'لا توجد صور أدلة.', 'No evidence photos.'))}</p>`;

  const section = (label, html) => `
    <div style="margin:18px 0 8px;">
      <div style="font-size:13px;font-weight:700;color:#00723f;margin-bottom:8px;">${escapeHtml(label)}</div>
      ${html}
    </div>`;

  return {
    subject: pick(lang, `الأثر الأخضر: اكتمل المشروع ${projectName}`, `GreenImpact: ${projectName} completed`),
    text: [
      intro,
      '',
      summaryLines.join('\n'),
      '',
      pick(lang, 'المراحل', 'Milestones'),
      milestoneText,
      '',
      pick(lang, 'المهام', 'Tasks'),
      taskText,
      '',
      pick(lang, 'صور الأدلة', 'Evidence photos'),
      imageText,
      '',
      actionUrl || '',
      galleryUrl || ''
    ].filter((line, index, list) => line !== '' || list[index - 1] !== '').join('\n'),
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'إشعار الإنجاز', 'Completion notice'),
      title,
      intro,
      bodyHtml: [
        messageBox(pick(lang, 'تفاصيل المشروع', 'Project details'), summaryLines.join('\n')),
        section(
          pick(lang, 'المراحل', 'Milestones'),
          milestoneRows.length
            ? detailTable(
              [pick(lang, 'المرحلة', 'Milestone'), pick(lang, 'الاستحقاق', 'Due'), pick(lang, 'المبلغ', 'Amount'), pick(lang, 'الحالة', 'Status')],
              milestoneRows
            )
            : `<p style="margin:0;font-size:14px;color:#5d6b64;">${escapeHtml(pick(lang, 'لا توجد مراحل مسجّلة.', 'No milestones recorded.'))}</p>`
        ),
        section(
          pick(lang, 'المهام', 'Tasks'),
          taskRows.length
            ? detailTable(
              [pick(lang, 'المهمة', 'Task'), pick(lang, 'المسؤول', 'Owner'), pick(lang, 'الاستحقاق', 'Due'), pick(lang, 'الحالة', 'Status')],
              taskRows
            )
            : `<p style="margin:0;font-size:14px;color:#5d6b64;">${escapeHtml(pick(lang, 'لا توجد مهام مسجّلة.', 'No tasks recorded.'))}</p>`
        ),
        section(pick(lang, 'صور الأدلة', 'Evidence photos'), imageHtml),
        galleryUrl ? `<p style="margin:12px 0 0;font-size:13px;"><a href="${escapeHtml(galleryUrl)}" style="color:#00723f;">${escapeHtml(pick(lang, 'عرض المشروع على الموقع', 'View the project on the website'))}</a></p>` : ''
      ].join(''),
      actionUrl,
      actionLabel: pick(lang, 'فتح المشروع', 'Open project'),
      note: pick(lang, 'أُرسل هذا الإشعار إلى مسؤول المنصة والجهة ومزوّد الخدمة بعد اكتمال المشروع.', 'This notice was sent to the platform admin, organisation, and service provider after the project was completed.')
    })
  };
}

function invoiceMoney(value, locale) {
  return formatMoney(value, locale);
}

export function invoiceIssuedEmail({ locale, invoice, organisation, provider, actionUrl }) {
  const lang = normalizeLocale(locale);
  const orgName = pick(lang, organisation?.name_ar || organisation?.name_en, organisation?.name_en || organisation?.name_ar) || '—';
  const providerName = pick(lang, provider?.name_ar || provider?.name_en, provider?.name_en || provider?.name_ar) || '—';
  const total = Number(invoice.amount_sar || 0) + Number(invoice.vat_sar || 0);
  const title = pick(lang, 'فاتورة جديدة بانتظار السداد', 'New invoice awaiting payment');
  const intro = pick(
    lang,
    `أصدر ${providerName} الفاتورة ${invoice.number} إلى ${orgName}. يمكنكم مراجعتها وتسجيل السداد من بوابة الجهة.`,
    `${providerName} issued invoice ${invoice.number} to ${orgName}. Review it and record payment from the organisation portal.`
  );
  const rows = [
    [pick(lang, 'رقم الفاتورة', 'Invoice number'), invoice.number || '—'],
    [pick(lang, 'رقم الفاتورة الضريبية', 'Tax invoice number'), invoice.tax_invoice_number || '—'],
    [pick(lang, 'مزوّد الخدمة', 'Service provider'), providerName],
    [pick(lang, 'طبيعة الخدمة', 'Nature of service'), pick(lang, invoice.nature_ar || invoice.nature_en, invoice.nature_en || invoice.nature_ar) || '—'],
    [pick(lang, 'الوصف', 'Description'), invoice.description || '—'],
    [pick(lang, 'المبلغ قبل الضريبة', 'Amount before VAT'), invoiceMoney(invoice.amount_sar, lang)],
    [pick(lang, 'ضريبة القيمة المضافة', 'VAT'), invoiceMoney(invoice.vat_sar, lang)],
    [pick(lang, 'الإجمالي', 'Total'), invoiceMoney(total, lang)],
    [pick(lang, 'تاريخ الاستحقاق', 'Due date'), formatDay(invoice.due_at)]
  ];
  return {
    subject: pick(lang, `الأثر الأخضر: فاتورة ${invoice.number} بانتظار السداد`, `GreenImpact: invoice ${invoice.number} awaiting payment`),
    text: `${intro}\n\n${rows.map((row) => `${row[0]}: ${row[1]}`).join('\n')}\n\n${actionUrl || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'فاتورة صادرة', 'Invoice issued'),
      title,
      intro,
      bodyHtml: detailTable([pick(lang, 'البند', 'Item'), pick(lang, 'التفاصيل', 'Details')], rows),
      actionUrl,
      actionLabel: pick(lang, 'عرض الفاتورة', 'View invoice'),
      note: pick(lang, 'تظهر الفاتورة أيضاً في صفحة الفواتير داخل بوابة الجهة.', 'The invoice is also listed on the Invoices page in the organisation portal.')
    })
  };
}

export function invoicePaidEmail({ locale, invoice, organisation, provider, actionUrl }) {
  const lang = normalizeLocale(locale);
  const orgName = pick(lang, organisation?.name_ar || organisation?.name_en, organisation?.name_en || organisation?.name_ar) || '—';
  const providerName = pick(lang, provider?.name_ar || provider?.name_en, provider?.name_en || provider?.name_ar) || '—';
  const total = Number(invoice.amount_sar || 0) + Number(invoice.vat_sar || 0);
  const title = pick(lang, 'تم سداد الفاتورة', 'Invoice paid');
  const intro = pick(
    lang,
    `سددت ${orgName} الفاتورة ${invoice.number}. يمكنكم مراجعة تفاصيل السداد من بوابة مزوّد الخدمة.`,
    `${orgName} paid invoice ${invoice.number}. Review the payment details in the service provider portal.`
  );
  const rows = [
    [pick(lang, 'رقم الفاتورة', 'Invoice number'), invoice.number || '—'],
    [pick(lang, 'الجهة', 'Organisation'), orgName],
    [pick(lang, 'مزوّد الخدمة', 'Service provider'), providerName],
    [pick(lang, 'الإجمالي المسدد', 'Amount paid'), invoiceMoney(total, lang)],
    [pick(lang, 'مرجع السداد', 'Payment reference'), invoice.payment_reference || '—'],
    [pick(lang, 'تاريخ السداد', 'Payment date'), formatDay(invoice.paid_at)]
  ];
  return {
    subject: pick(lang, `الأثر الأخضر: سُددت الفاتورة ${invoice.number}`, `GreenImpact: invoice ${invoice.number} paid`),
    text: `${intro}\n\n${rows.map((row) => `${row[0]}: ${row[1]}`).join('\n')}\n\n${actionUrl || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'سداد فاتورة', 'Invoice payment'),
      title,
      intro,
      bodyHtml: detailTable([pick(lang, 'البند', 'Item'), pick(lang, 'التفاصيل', 'Details')], rows),
      actionUrl,
      actionLabel: pick(lang, 'عرض الفاتورة', 'View invoice'),
      note: pick(lang, 'أُرسل هذا الإشعار إلى مزوّد الخدمة بعد تسجيل السداد.', 'This notice was sent to the service provider after payment was recorded.')
    })
  };
}

export function invoiceReviewEmail({ locale, invoice, organisation, provider, actionUrl, kind, comment }) {
  const lang = normalizeLocale(locale);
  const orgName = pick(lang, organisation?.name_ar || organisation?.name_en, organisation?.name_en || organisation?.name_ar) || '—';
  const providerName = pick(lang, provider?.name_ar || provider?.name_en, provider?.name_en || provider?.name_ar) || '—';
  const rejected = kind === 'rejected';
  const updated = kind === 'updated';
  const title = updated
    ? pick(lang, 'حدّث مزوّد الخدمة الفاتورة', 'The service provider updated the invoice')
    : rejected
      ? pick(lang, 'رُفضت الفاتورة', 'Invoice rejected')
      : pick(lang, 'طُلب تصحيح الفاتورة', 'Invoice correction requested');
  const intro = updated
    ? pick(lang, `حدّث ${providerName} الفاتورة ${invoice.number} بعد مراجعة ${orgName}.`, `${providerName} updated invoice ${invoice.number} after ${orgName} reviewed it.`)
    : rejected
      ? pick(lang, `رفضت ${orgName} الفاتورة ${invoice.number}. راجع السبب وتواصل عبر محادثة الفاتورة.`, `${orgName} rejected invoice ${invoice.number}. Review the reason and continue in the invoice chat.`)
      : pick(lang, `طلبت ${orgName} تصحيح الفاتورة ${invoice.number}. حدّث الفاتورة أو رد في المحادثة.`, `${orgName} asked for a correction on invoice ${invoice.number}. Update the invoice or reply in the chat.`);
  const rows = [
    [pick(lang, 'رقم الفاتورة', 'Invoice number'), invoice.number || '—'],
    [pick(lang, 'المبلغ الحالي', 'Current amount'), formatMoney(Number(invoice.amount_sar || 0) + Number(invoice.vat_sar || 0), lang)],
    [pick(lang, 'المبلغ المتوقع', 'Expected amount'), invoice.expected_amount_sar != null ? formatMoney(invoice.expected_amount_sar, lang) : '—'],
    [pick(lang, 'التعليق', 'Comment'), comment || invoice.review_comment || invoice.rejection_reason || '—']
  ];
  return {
    subject: pick(lang, `الأثر الأخضر: ${title} ${invoice.number}`, `GreenImpact: ${title} ${invoice.number}`),
    text: `${intro}\n\n${rows.map((row) => `${row[0]}: ${row[1]}`).join('\n')}\n\n${actionUrl || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'مراجعة فاتورة', 'Invoice review'),
      title,
      intro,
      bodyHtml: detailTable([pick(lang, 'البند', 'Item'), pick(lang, 'التفاصيل', 'Details')], rows),
      actionUrl,
      actionLabel: pick(lang, 'فتح الفاتورة', 'Open invoice'),
      note: pick(lang, 'يمكن للطرفين متابعة النقاش من محادثة الفاتورة.', 'Both parties can continue the discussion in the invoice chat.')
    })
  };
}

export function taskDueDigestEmail({ locale, recipientName, tasks = [], actionUrl }) {
  const lang = normalizeLocale(locale);
  const title = pick(lang, 'مهام معلّقة حتى نهاية اليوم', 'Pending tasks at end of day');
  const intro = pick(
    lang,
    recipientName ? `${recipientName}، لديك مهام لم تُنجز بعد وقد حان موعدها أو تجاوزته.` : 'لديك مهام لم تُنجز بعد وقد حان موعدها أو تجاوزته.',
    recipientName ? `${recipientName}, you still have pending tasks that are due today or overdue.` : 'You still have pending tasks that are due today or overdue.'
  );
  const rows = tasks.map((task) => [
    task.title || '—',
    pick(lang, task.project_ar || task.project_en, task.project_en || task.project_ar) || task.project_code || '—',
    formatDay(task.end_date || task.due_date),
    statusLabel(lang, task.status)
  ]);
  const textRows = rows.map((row) => `- ${row.join(' · ')}`).join('\n');
  return {
    subject: pick(lang, 'الأثر الأخضر: تذكير بمهام نهاية اليوم', 'GreenImpact: end-of-day task reminder'),
    text: `${intro}\n\n${textRows}\n\n${actionUrl || ''}`,
    html: layout({
      locale: lang,
      eyebrow: pick(lang, 'تذكير يومي', 'Daily reminder'),
      title,
      intro,
      bodyHtml: detailTable(
        [pick(lang, 'المهمة', 'Task'), pick(lang, 'المشروع', 'Project'), pick(lang, 'الاستحقاق', 'Due'), pick(lang, 'الحالة', 'Status')],
        rows
      ),
      actionUrl,
      actionLabel: pick(lang, 'فتح مهامي', 'Open my work'),
      note: pick(lang, 'يُرسل هذا التذكير في نهاية اليوم للمهام المعلّقة حسب تاريخ الاستحقاق.', 'This reminder is sent at the end of the day for pending tasks based on the due date.')
    })
  };
}
