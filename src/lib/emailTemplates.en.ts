import type { EmailTemplateKey } from "./emailTemplateKeys";

// De Engelse standaardteksten van de mails, voor gebruikers met Engels als
// taal (User.locale). Zelfde {{velden}} als de Nederlandse in
// src/lib/email.ts; een aanpassing in Admin → E-mails → English gaat voor.
// De test emailTemplates.en.test.ts bewaakt dat elke mail een Engelse versie
// heeft met dezelfde velden.
export const EMAIL_TEMPLATES_EN: Record<EmailTemplateKey, { subject: string; bodyHtml: string }> = {
  verification: {
    subject: "Welcome to Publito.nl – please confirm your email address",
    bodyHtml: `<h1>Welcome to Publito!</h1>
<p>Hi {{firstName}},</p>
<p>Great to have you! You are one step away from links on Dutch websites. Confirm your email address to activate your account.</p>
<a class="knop" href="{{verifyUrl}}">Activate account</a>
<p class="klein">Button not working? Copy this link into your browser:<br><a href="{{verifyUrl}}">{{verifyUrl}}</a></p>
<p class="klein">The link is valid for 24 hours. Didn't create an account? Then you can ignore this email.</p>
<div class="kader"><strong>How it works</strong><br>
1&nbsp; Choose a website from the offer<br>
2&nbsp; Supply your text, or let us write it<br>
3&nbsp; We place the link and you see it live</div>`,
  },
  password_reset: {
    subject: "Reset your password",
    bodyHtml: `<h1>Set a new password</h1>
<p>You asked for a new password. Click the button to choose one.</p>
<a class="knop" href="{{resetUrl}}">Set a new password</a>
<p class="klein">The link is valid for 15 minutes. Didn't request this? Then you can ignore this email; your password stays the same.</p>`,
  },
  account_exists: {
    subject: "You are already a customer of Publito.nl",
    bodyHtml: `<h1>You are already a customer</h1>
<p>You wanted to create an account, but there is no need: with this email address you are already a customer of ours. Choose your password below and you will see your orders, prices and invoices straight away.</p>
<a class="knop" href="{{resetUrl}}">Choose a password</a>
<p class="klein">The link is valid for 24 hours. Didn't request this? Then you can ignore this email.</p>`,
  },
  invite: {
    subject: "You can now also order online at Publito.nl",
    bodyHtml: `<h1>You can now also order online</h1>
<p>Hi {{firstName}},</p>
<p>You order from us by email. From now on you can also do that on our platform. You already have an account there; you only need to choose a password.{{ordersHtml}}</p>
<p><strong>What's in it for you?</strong></p>
<ul>
<li><strong>Choose yourself:</strong> all websites, with metrics such as DR and traffic, at your prices.</li>
<li><strong>Always know where your link is:</strong> from ordered and written to placed and live.</li>
<li><strong>Everything in one place:</strong> your orders and invoices, whenever you need them.</li>
<li><strong>Whenever it suits you:</strong> order day and night, without waiting for an email.</li>
</ul>
<a class="knop" href="{{inviteUrl}}">Choose a password</a>
<p class="klein">The link is valid for 7 days. Prefer to keep ordering by email? That's fine; then you can ignore this email.</p>`,
  },
  order_confirmation: {
    subject: "Your order confirmation",
    bodyHtml: `<h1>Thank you for your order!</h1>
<p>We have received your payment for <strong>{{domain}}</strong>.</p>
<p>Amount: <strong>&euro;{{amount}}</strong> (incl. VAT)</p>
{{contentNoteHtml}}
<a class="knop" href="{{orderUrl}}">View your order</a>`,
  },
  new_order_notification: {
    subject: "New order received",
    bodyHtml: `<h1>New order</h1>
<p>You have received a new paid order for <strong>{{domain}}</strong> (&euro;{{amount}}).</p>
<a class="knop" href="{{ordersUrl}}">View your orders</a>`,
  },
  order_published: {
    subject: "Your placement is live",
    bodyHtml: `<h1>Your link is live!</h1>
<p>Good news: this is now online.</p>
<ul>{{liveLinksHtml}}</ul>
{{stillToComeHtml}}
<a class="knop" href="{{orderUrl}}">View your order</a>`,
  },
  placement_expiring: {
    subject: "Your placement on {{domain}} expires on {{expiresOn}}",
    bodyHtml: `<h1>Your placement expires soon</h1>
<p>The period of your placement on <strong>{{domain}}</strong> ends on <strong>{{expiresOn}}</strong>:</p>
<p><a href="{{liveUrl}}">{{liveUrl}}</a></p>
<p>If you don't renew, the placement goes offline after that date.</p>
<a class="knop" href="{{renewUrl}}">Renew placement</a>`,
  },
  content_reminder: {
    subject: "Don't forget to supply your content? Order #{{orderNumber}}",
    bodyHtml: `<h1>We are still waiting for your content</h1>
<p>You have paid for order #{{orderNumber}}, but we have not yet received your content for <strong>{{domains}}</strong>.</p>
<p>As soon as you fill it in, we will get to work on it.</p>
<a class="knop" href="{{fillUrl}}">Fill in now</a>`,
  },
  email_change: {
    subject: "Confirm your new email address",
    bodyHtml: `<h1>Confirm your new email address</h1>
<p>You want to log in with <strong>{{newEmail}}</strong> from now on.</p>
<a class="knop" href="{{confirmUrl}}">Confirm email address</a>
<p class="klein">The link is valid for 24 hours. Until you confirm, you log in with your current email address. Didn't request this? Then you can ignore this email.</p>`,
  },
  email_changed: {
    subject: "Your email address has been changed",
    bodyHtml: `<h1>Your email address has been changed</h1>
<p>The email address of your Publito account has been changed to <strong>{{newEmail}}</strong>. You now log in with it.</p>
<p>Didn't do this yourself? Then contact us right away.</p>`,
  },
  password_changed: {
    subject: "Your password has been changed",
    bodyHtml: `<h1>Your password has been changed</h1>
<p>The password of your Publito account has just been changed. You have been logged out on other devices.</p>
<p>Didn't do this yourself? Then contact us right away.</p>`,
  },
  admin_login: {
    subject: "Someone logged in to your admin account",
    bodyHtml: `<h1>Someone logged in to your admin account</h1>
<div class="kader">When: <strong>{{when}}</strong><br>Device: <strong>{{device}}</strong><br>IP address: <strong>{{ip}}</strong></div>
<p>Was this you? Then you don't need to do anything.</p>
<p>Was this <strong>not</strong> you? Click the button right away: your account is logged out on all devices and you choose a new password. Customers won't notice anything.</p>
<a class="knop" href="{{notMeUrl}}">This wasn't me</a>`,
  },
  account_locked: {
    subject: "Your account is temporarily locked",
    bodyHtml: `<h1>Your account is temporarily locked</h1>
<p>Someone tried to log in to your account 10 times in a row with a wrong password or code. That's why it is locked for the next {{minutes}} minutes.</p>
<p>Was this you? Then wait a moment, or choose a new password.</p>
<p>Was this <strong>not</strong> you? Then choose a new password to be safe.</p>
<a class="knop" href="{{resetUrl}}">Choose a new password</a>`,
  },
  new_message: {
    subject: "New message about order #{{orderNumber}}",
    bodyHtml: `<h1>You have a new message</h1>
<p>About order #{{orderNumber}}:</p>
<div class="kader">{{messageHtml}}</div>
<a class="knop" href="{{orderUrl}}">View and reply</a>`,
  },
  collective_invoice: {
    subject: "Invoice {{invoiceNumber}} — {{period}}",
    bodyHtml: `<h1>Your monthly invoice for {{period}}</h1>
<p>Attached is invoice <strong>{{invoiceNumber}}</strong> for the links you ordered from us in {{period}}.</p>
<div class="kader">Amount: <strong>&euro;{{amount}}</strong><br>Pay before: <strong>{{dueDate}}</strong><br>Account: <strong>{{iban}}</strong> stating {{invoiceNumber}}</div>
<a class="knop" href="{{invoicesUrl}}">View your invoices</a>`,
  },
  invoice_reminder: {
    subject: "Reminder: invoice {{invoiceNumber}}",
    bodyHtml: `<h1>Reminder: invoice {{invoiceNumber}}</h1>
<p>We have not yet received payment of invoice <strong>{{invoiceNumber}}</strong> ({{period}}). It was due by {{dueDate}}.</p>
<div class="kader">Amount: <strong>&euro;{{amount}}</strong><br>Account: <strong>{{iban}}</strong> stating {{invoiceNumber}}</div>
<p>Already paid? Then you can ignore this email. The invoice is attached once more.</p>
<a class="knop" href="{{invoicesUrl}}">View your invoices</a>`,
  },
  update_subscribe_confirm: {
    subject: "Confirm your sign-up for Google updates",
    bodyHtml: `<h1>One more click</h1>
<p>You'd like an email from Publito as soon as Google starts a new update to its search results. Confirm your sign-up with the button.</p>
<a class="knop" href="{{confirmUrl}}">Confirm sign-up</a>
<p class="klein">Button not working? Copy this link into your browser:<br><a href="{{confirmUrl}}">{{confirmUrl}}</a></p>
<p class="klein">Didn't sign up? Then you can ignore this email; you won't hear from us.</p>`,
  },
  update_new: {
    subject: "Google has started the {{updateName}}",
    bodyHtml: `<h1>The {{updateName}} has started</h1>
<p>On {{startDate}} Google started rolling out the <strong>{{updateName}}</strong>. A rollout usually takes one to three weeks; ranking swings are normal during that time.</p>
<div class="kader">{{explanation}}</div>
<a class="knop" href="{{updateUrl}}">What does it mean for your site?</a>
<p class="klein">You receive this email because you signed up on publito.nl. <a href="{{unsubscribeUrl}}">Unsubscribe</a></p>`,
  },
};
