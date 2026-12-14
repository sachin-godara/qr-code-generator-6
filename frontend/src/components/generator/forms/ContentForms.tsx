import React, { useState, useEffect, useId, useRef } from 'react';
import { useQRStore } from '@/store/useQRStore';
import { useTranslation } from '@/i18n/useTranslation';
import { Select } from '@/components/ui/Select';
import {
  buildEpcSepaPayload,
  buildGs1DigitalLinkPayload,
  buildPixEmvCoPayload,
  buildUrlWithUtm,
  extractUtmFromUrl,
  type PixKeyKind,
  type UtmParams,
} from '@/utils/paymentPayloads';
import {
  buildEventIcal,
  buildWifiPayload,
  detectUsdtNetworkFromAddress,
  escapeVCardField,
  parseEventIcal,
  parseWifiPayload,
  splitUnescaped,
  unescapeVCardField,
  validateUsdtAddress,
  type UsdtNetwork,
} from '@/utils/qrPayloadEncoding';

const Input = ({ label, id: propId, name: propName, ...props }: any) => {
  const generatedId = useId();
  const id = propId || generatedId;
  const name = propName || id;
  return (
    <div className="space-y-1">
      {label && <label htmlFor={id} className="text-xs font-semibold text-on-surface-variant">{label}</label>}
      <input 
        id={id}
        name={name}
        className="w-full p-3 sm:p-2.5 text-base sm:text-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/60 hover:border-outline focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
        {...props}
      />
    </div>
  );
};

const Textarea = ({ label, id: propId, name: propName, ...props }: any) => {
  const generatedId = useId();
  const id = propId || generatedId;
  const name = propName || id;
  return (
    <div className="space-y-1">
      {label && <label htmlFor={id} className="text-xs font-semibold text-on-surface-variant">{label}</label>}
      <textarea 
        id={id}
        name={name}
        className="w-full p-2.5 text-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/60 hover:border-outline focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all min-h-[80px]"
        {...props}
      />
    </div>
  );
};



export const UrlForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();

  const [rawUrl, setRawUrl] = useState(() => extractUtmFromUrl(settings.contentData).baseUrl);
  const [utm, setUtm] = useState<UtmParams>(() => extractUtmFromUrl(settings.contentData).utm);
  const [utmOpen, setUtmOpen] = useState(() => {
    const init = extractUtmFromUrl(settings.contentData).utm;
    return Boolean(init.utm_source || init.utm_medium || init.utm_campaign || init.utm_term || init.utm_content);
  });
  const lastEmittedRef = useRef(settings.contentData);

  // Sync from external store changes (e.g. reset / preset / switching back) without overwriting keystrokes
  useEffect(() => {
    if (settings.contentData !== lastEmittedRef.current) {
      const parsed = extractUtmFromUrl(settings.contentData);
      setRawUrl(parsed.baseUrl);
      setUtm(parsed.utm);
      lastEmittedRef.current = settings.contentData;
    }
  }, [settings.contentData]);

  useEffect(() => {
    const assembled = buildUrlWithUtm(rawUrl, utm);
    if (assembled !== lastEmittedRef.current) {
      lastEmittedRef.current = assembled;
      updateSettings({ contentData: assembled });
    }
  }, [rawUrl, utm]);

  const activeCount = (['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const).filter(
    (k) => Boolean((utm[k] || '').trim())
  ).length;

  const applyPreset = (source: string, medium: string) => {
    setUtm((prev) => ({ ...prev, utm_source: source, utm_medium: medium }));
    setUtmOpen(true);
  };

  return (
    <div className="space-y-3">
      <Input
        label={t("studio.forms.url.label")}
        type="url"
        placeholder={t("studio.forms.url.placeholder")}
        value={rawUrl}
        onChange={(e: any) => setRawUrl(e.target.value)}
      />

      <div className="rounded-lg border border-outline-variant bg-surface-container-low/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setUtmOpen((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <span>{t("studio.forms.url.utmToggle", {}, "UTM Campaign Builder")}</span>
            {activeCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary font-mono text-[10px]">
                {t("studio.forms.url.utmActiveCount", { count: activeCount }, `${activeCount} active`)}
              </span>
            )}
          </span>
          <span className="text-on-surface-variant">{utmOpen ? "−" : "+"}</span>
        </button>

        {utmOpen && (
          <div className="p-3.5 pt-2 border-t border-outline-variant space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-on-surface-variant mr-1">
                {t("studio.forms.url.utmPresetsLabel", {}, "Presets:")}
              </span>
              {[
                { key: "presetFlyer", src: "flyer", med: "print_qr" },
                { key: "presetPackaging", src: "packaging", med: "product_box" },
                { key: "presetMenu", src: "table_menu", med: "hospitality_qr" },
                { key: "presetEvent", src: "event_badge", med: "offline_qr" },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.src, p.med)}
                  className="px-2 py-1 text-[11px] font-medium rounded border border-outline-variant bg-surface-container-lowest hover:border-primary text-on-surface transition-colors cursor-pointer"
                >
                  {t(`studio.forms.url.${p.key}`)}
                </button>
              ))}
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setUtm({ utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', utm_content: '' })
                  }
                  className="ml-auto text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  {t("studio.forms.url.utmClear", {}, "Clear UTM")}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label={t("studio.forms.url.utmSource", {}, "Source (utm_source)")}
                placeholder={t("studio.forms.url.utmSourcePlaceholder", {}, "flyer, packaging, newsletter")}
                value={utm.utm_source || ''}
                onChange={(e: any) => setUtm((prev) => ({ ...prev, utm_source: e.target.value }))}
              />
              <Input
                label={t("studio.forms.url.utmMedium", {}, "Medium (utm_medium)")}
                placeholder={t("studio.forms.url.utmMediumPlaceholder", {}, "print_qr, qr_code")}
                value={utm.utm_medium || ''}
                onChange={(e: any) => setUtm((prev) => ({ ...prev, utm_medium: e.target.value }))}
              />
              <Input
                label={t("studio.forms.url.utmCampaign", {}, "Campaign (utm_campaign)")}
                placeholder={t("studio.forms.url.utmCampaignPlaceholder", {}, "spring_launch_2026")}
                value={utm.utm_campaign || ''}
                onChange={(e: any) => setUtm((prev) => ({ ...prev, utm_campaign: e.target.value }))}
              />
              <Input
                label={t("studio.forms.url.utmContent", {}, "Content (utm_content)")}
                placeholder="cta_banner"
                value={utm.utm_content || ''}
                onChange={(e: any) => setUtm((prev) => ({ ...prev, utm_content: e.target.value }))}
              />
            </div>

            <Input
              label={t("studio.forms.url.utmTerm", {}, "Term (utm_term)")}
              placeholder="optional_keyword"
              value={utm.utm_term || ''}
              onChange={(e: any) => setUtm((prev) => ({ ...prev, utm_term: e.target.value }))}
            />

            {activeCount > 0 && settings.contentData && (
              <div className="p-2.5 rounded-lg bg-surface-container border border-outline-variant text-xs break-all">
                <span className="font-semibold text-on-surface mr-1.5">
                  {t("studio.forms.url.utmPreviewLabel", {}, "Encoded URL:")}
                </span>
                <span className="font-mono text-primary">{settings.contentData}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const TextForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  return (
    <Textarea 
      label={t("studio.forms.text.label")} 
      placeholder={t("studio.forms.text.placeholder")} 
      value={settings.contentData} 
      onChange={(e: any) => updateSettings({ contentData: e.target.value })} 
    />
  );
};

export const PhoneForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [val, setVal] = useState(settings.contentData.replace('tel:', ''));
  useEffect(() => { updateSettings({ contentData: `tel:${val}` }); }, [val]);
  return (
    <Input 
      label={t("studio.forms.phone.label")} 
      type="tel" 
      placeholder={t("studio.forms.phone.placeholder")} 
      value={val} 
      onChange={(e: any) => setVal(e.target.value)} 
    />
  );
};

export const SmsForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseSms = (str: string) => {
    const match = str.match(/^smsto:([^:]*):?(.*)$/i);
    return match ? { phone: match[1], msg: match[2] } : { phone: '', msg: '' };
  };
  const [phone, setPhone] = useState(parseSms(settings.contentData).phone);
  const [msg, setMsg] = useState(parseSms(settings.contentData).msg);
  useEffect(() => { updateSettings({ contentData: `smsto:${phone}:${msg}` }); }, [phone, msg]);
  return (
    <div className="space-y-3">
      <Input 
        label={t("studio.forms.sms.phoneLabel")} 
        type="tel" 
        placeholder={t("studio.forms.sms.phonePlaceholder")} 
        value={phone} 
        onChange={(e: any) => setPhone(e.target.value)} 
      />
      <Textarea 
        label={t("studio.forms.sms.messageLabel")} 
        placeholder={t("studio.forms.sms.messagePlaceholder")} 
        value={msg} 
        onChange={(e: any) => setMsg(e.target.value)} 
      />
    </div>
  );
};

export const WhatsAppForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseWa = (str: string) => {
    try {
      const url = new URL(str);
      return { phone: url.pathname.replace('/', ''), msg: url.searchParams.get('text') || '' };
    } catch { return { phone: '', msg: '' }; }
  };
  const [phone, setPhone] = useState(parseWa(settings.contentData).phone);
  const [msg, setMsg] = useState(parseWa(settings.contentData).msg);
  useEffect(() => { 
    updateSettings({ contentData: `https://wa.me/${phone.replace(/[^0-9]/g, '')}${msg ? `?text=${encodeURIComponent(msg)}` : ''}` }); 
  }, [phone, msg]);
  return (
    <div className="space-y-3">
      <Input 
        label={t("studio.forms.whatsapp.phoneLabel")} 
        type="tel" 
        placeholder={t("studio.forms.whatsapp.phonePlaceholder")} 
        value={phone} 
        onChange={(e: any) => setPhone(e.target.value)} 
      />
      <Textarea 
        label={t("studio.forms.whatsapp.messageLabel")} 
        placeholder={t("studio.forms.whatsapp.messagePlaceholder")} 
        value={msg} 
        onChange={(e: any) => setMsg(e.target.value)} 
      />
    </div>
  );
};

export const EmailForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseEmail = (str: string) => {
    const match = str.match(/^mailto:([^?]*)\??(.*)$/i);
    if (!match) return { to: '', sub: '', body: '' };
    const params = new URLSearchParams(match[2] || '');
    return { to: match[1], sub: params.get('subject') || '', body: params.get('body') || '' };
  };
  const [to, setTo] = useState(parseEmail(settings.contentData).to);
  const [sub, setSub] = useState(parseEmail(settings.contentData).sub);
  const [body, setBody] = useState(parseEmail(settings.contentData).body);
  
  useEffect(() => {
    const params = new URLSearchParams();
    if (sub) params.append('subject', sub);
    if (body) params.append('body', body);
    const qs = params.toString();
    updateSettings({ contentData: `mailto:${to}${qs ? `?${qs}` : ''}` });
  }, [to, sub, body]);

  return (
    <div className="space-y-3">
      <Input 
        label={t("studio.forms.email.toLabel")} 
        type="email" 
        placeholder={t("studio.forms.email.toPlaceholder")} 
        value={to} 
        onChange={(e: any) => setTo(e.target.value)} 
      />
      <Input 
        label={t("studio.forms.email.subjectLabel")} 
        placeholder={t("studio.forms.email.subjectPlaceholder")} 
        value={sub} 
        onChange={(e: any) => setSub(e.target.value)} 
      />
      <Textarea 
        label={t("studio.forms.email.bodyLabel")} 
        placeholder={t("studio.forms.email.bodyPlaceholder")} 
        value={body} 
        onChange={(e: any) => setBody(e.target.value)} 
      />
    </div>
  );
};

export const VCardForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseVcard = (str: string) => {
    const getField = (prefix: string) => {
      const match = str.match(new RegExp(`^${prefix}(?:;[^:]*)?:([^\\r\\n]*)$`, 'mi'));
      return match ? match[1].trim() : '';
    };
    const nParts = splitUnescaped(getField('N'), ';').map(unescapeVCardField);
    const adrParts = splitUnescaped(getField('ADR'), ';').map(unescapeVCardField).filter(Boolean);
    return {
      fName: nParts[1] || '',
      lName: nParts[0] || '',
      phone: unescapeVCardField(getField('TEL')),
      email: unescapeVCardField(getField('EMAIL')),
      org: unescapeVCardField(getField('ORG')),
      title: unescapeVCardField(getField('TITLE')),
      url: getField('URL'),
      adr: adrParts.join(' ').trim(),
    };
  };
  const [data, setData] = useState(parseVcard(settings.contentData));
  
  useEffect(() => {
    const fn = `${data.fName} ${data.lName}`.trim();
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${escapeVCardField(data.lName)};${escapeVCardField(data.fName)};;;`,
      `FN:${escapeVCardField(fn)}`,
      `ORG:${escapeVCardField(data.org)}`,
      `TITLE:${escapeVCardField(data.title)}`,
      `TEL:${escapeVCardField(data.phone)}`,
      `EMAIL:${escapeVCardField(data.email)}`,
      `URL:${data.url}`,
      `ADR:;;${escapeVCardField(data.adr)};;;;`,
      'END:VCARD',
    ].join('\n');
    updateSettings({ contentData: vcard });
  }, [data]);

  const set = (k: keyof typeof data, v: string) => setData(p => ({ ...p, [k]: v }));

  return (
    <div className="grid grid-cols-2 gap-3">
      <Input label={t("studio.forms.vcard.firstName")} placeholder="John" value={data.fName} onChange={(e: any) => set('fName', e.target.value)} />
      <Input label={t("studio.forms.vcard.lastName")} placeholder="Doe" value={data.lName} onChange={(e: any) => set('lName', e.target.value)} />
      <Input label={t("studio.forms.vcard.phone")} type="tel" placeholder="+1234567890" value={data.phone} onChange={(e: any) => set('phone', e.target.value)} />
      <Input label={t("studio.forms.vcard.email")} type="email" placeholder="john@example.com" value={data.email} onChange={(e: any) => set('email', e.target.value)} />
      <Input label={t("studio.forms.vcard.organization")} placeholder="Acme Corp" value={data.org} onChange={(e: any) => set('org', e.target.value)} />
      <Input label={t("studio.forms.vcard.title")} placeholder="Software Engineer" value={data.title} onChange={(e: any) => set('title', e.target.value)} />
      <div className="col-span-2">
        <Input label={t("studio.forms.vcard.url")} type="url" placeholder="https://example.com" value={data.url} onChange={(e: any) => set('url', e.target.value)} />
      </div>
      <div className="col-span-2">
        <Textarea label={t("studio.forms.vcard.address")} placeholder="123 Main St, City, Country" value={data.adr} onChange={(e: any) => set('adr', e.target.value)} />
      </div>
    </div>
  );
};

export const WifiForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [data, setData] = useState(() => parseWifiPayload(settings.contentData));
  
  useEffect(() => {
    updateSettings({ contentData: buildWifiPayload(data) });
  }, [data]);

  const set = (k: keyof typeof data, v: any) => setData(p => ({ ...p, [k]: v }));

  return (
    <div className="space-y-3">
      <Input label={t("studio.forms.wifi.ssidLabel")} placeholder={t("studio.forms.wifi.ssidPlaceholder")} value={data.ssid} onChange={(e: any) => set('ssid', e.target.value)} />
      <Input label={t("studio.forms.wifi.passwordLabel")} type="password" placeholder={t("studio.forms.wifi.passwordPlaceholder")} value={data.pass} onChange={(e: any) => set('pass', e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Select label={t("studio.forms.wifi.encryptionLabel")} value={data.type} onChange={(e: any) => set('type', e.target.value)}>
          <option value="WPA">{t("studio.forms.wifi.wpa")}</option>
          <option value="WEP">{t("studio.forms.wifi.wep")}</option>
          <option value="nopass">{t("studio.forms.wifi.none")}</option>
        </Select>
        <div className="flex items-center space-x-2 pt-6">
          <input type="checkbox" id="hiddenWifi" checked={data.hidden} onChange={(e: any) => set('hidden', e.target.checked)} className="rounded border-gray-300" />
          <label htmlFor="hiddenWifi" className="text-sm font-medium">{t("studio.forms.wifi.hiddenLabel")}</label>
        </div>
      </div>
    </div>
  );
};

export const LocationForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseLoc = (str: string) => {
    const geoMatch = str.match(/^geo:.*?(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (geoMatch) return { lat: geoMatch[1], lng: geoMatch[2] };
    const mapsMatch = str.match(/(?:q|query)=(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (mapsMatch) return { lat: mapsMatch[1], lng: mapsMatch[2] };
    return { lat: '', lng: '' };
  };
  const [lat, setLat] = useState(parseLoc(settings.contentData).lat);
  const [lng, setLng] = useState(parseLoc(settings.contentData).lng);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { 
    if (lat || lng) {
      updateSettings({ contentData: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` }); 
    }
  }, [lat, lng]);

  const getLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      setError('');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLat(position.coords.latitude.toFixed(6));
          setLng(position.coords.longitude.toFixed(6));
          setLoading(false);
        },
        (error) => {
          let msg = t("studio.forms.location.errGeneric");
          if (error.code === 1) msg = t("studio.forms.location.errDenied");
          else if (error.code === 2) msg = t("studio.forms.location.errUnavailable");
          else if (error.code === 3) msg = t("studio.forms.location.errTimeout");
          
          setError(msg);
          setLoading(false);
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    } else {
      setError(t("studio.forms.location.errUnsupported"));
    }
  };
  
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Input label={t("studio.forms.location.latLabel")} placeholder={t("studio.forms.location.latPlaceholder")} value={lat} onChange={(e: any) => setLat(e.target.value)} />
        <Input label={t("studio.forms.location.lngLabel")} placeholder={t("studio.forms.location.lngPlaceholder")} value={lng} onChange={(e: any) => setLng(e.target.value)} />
      </div>
      <button 
        type="button"
        onClick={getLocation} 
        disabled={loading}
        className="w-full py-2.5 px-4 bg-surface-container-low hover:bg-surface-container active:bg-surface-container-high text-on-surface border border-outline-variant rounded-md text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        {loading ? t("studio.forms.location.gettingLocation") : t("studio.forms.location.useMyLocation")}
      </button>
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
};

export const EventForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [data, setData] = useState(() => parseEventIcal(settings.contentData));

  useEffect(() => {
    updateSettings({ contentData: buildEventIcal(data) });
  }, [data]);

  const set = (k: keyof typeof data, v: string) => setData(p => ({ ...p, [k]: v }));

  return (
    <div className="space-y-3">
      <Input label={t("studio.forms.event.title")} placeholder="Birthday Party" value={data.title} onChange={(e: any) => set('title', e.target.value)} />
      <Input label={t("studio.forms.event.location")} placeholder="123 Party Lane" value={data.loc} onChange={(e: any) => set('loc', e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Input label={t("studio.forms.event.startDate")} type="datetime-local" value={data.start} onChange={(e: any) => set('start', e.target.value)} />
        <Input label={t("studio.forms.event.endDate")} type="datetime-local" value={data.end} onChange={(e: any) => set('end', e.target.value)} />
      </div>
      <Textarea label={t("studio.forms.event.description")} placeholder="Agenda, dress code, or notes..." value={data.desc} onChange={(e: any) => set('desc', e.target.value)} />
    </div>
  );
};

export const UpiForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseUpi = (str: string) => {
    const match = str.match(/^upi:\/\/pay\?(.*)$/i);
    if (!match) return { vpa: '', name: '', amount: '' };
    const params = new URLSearchParams(match[1]);
    return { vpa: params.get('pa') || '', name: params.get('pn') || '', amount: params.get('am') || '' };
  };
  const [data, setData] = useState(parseUpi(settings.contentData));

  useEffect(() => {
    const params = new URLSearchParams();
    if (data.vpa) params.append('pa', data.vpa);
    if (data.name) params.append('pn', data.name);
    if (data.amount) { params.append('am', data.amount); params.append('cu', 'INR'); }
    updateSettings({ contentData: `upi://pay?${params.toString()}` });
  }, [data]);

  const set = (k: keyof typeof data, v: string) => setData(p => ({ ...p, [k]: v }));

  return (
    <div className="space-y-3">
      <Input label={t("studio.forms.upi.vpaLabel")} placeholder={t("studio.forms.upi.vpaPlaceholder")} value={data.vpa} onChange={(e: any) => set('vpa', e.target.value)} />
      <Input label={t("studio.forms.upi.nameLabel")} placeholder={t("studio.forms.upi.namePlaceholder")} value={data.name} onChange={(e: any) => set('name', e.target.value)} />
      <Input label={t("studio.forms.upi.amountLabel")} type="number" placeholder="100.00" value={data.amount} onChange={(e: any) => set('amount', e.target.value)} />
    </div>
  );
};

export const CryptoForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parseCrypto = (str: string): { coin: string; network: UsdtNetwork; addr: string; amount: string } => {
    const trimmed = String(str ?? "").trim();
    const detectedUsdtNet = detectUsdtNetworkFromAddress(trimmed);
    if (detectedUsdtNet) {
      return { coin: 'usdt', network: detectedUsdtNet, addr: trimmed, amount: '' };
    }
    const match = trimmed.match(/^(bitcoin|ethereum|litecoin):([^?]+)\??(.*)$/i);
    if (!match) return { coin: 'bitcoin', network: 'TRC-20', addr: '', amount: '' };
    const params = new URLSearchParams(match[3] || '');
    return { coin: match[1].toLowerCase(), network: 'TRC-20', addr: match[2], amount: params.get('amount') || '' };
  };
  const [data, setData] = useState(() => parseCrypto(settings.contentData));

  useEffect(() => {
    if (data.coin === 'usdt') {
      updateSettings({ contentData: data.addr.trim() });
      return;
    }
    const q = data.amount ? `?amount=${data.amount}` : '';
    updateSettings({ contentData: `${data.coin}:${data.addr}${q}` });
  }, [data]);

  const set = (k: keyof typeof data, v: any) => setData(p => ({ ...p, [k]: v }));
  const isUsdt = data.coin === 'usdt';
  const showUsdtInvalid = isUsdt && data.addr.trim().length > 0 && !validateUsdtAddress(data.addr, data.network);
  const addrPlaceholder = isUsdt
    ? (data.network === 'ERC-20'
        ? '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
        : data.network === 'Solana'
          ? '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV'
          : 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t')
    : '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';

  return (
    <div className="space-y-3">
      <Select label={t("studio.forms.crypto.currencyLabel")} value={data.coin} onChange={(e: any) => set('coin', e.target.value)}>
        <option value="bitcoin">Bitcoin (BTC)</option>
        <option value="ethereum">Ethereum (ETH)</option>
        <option value="litecoin">Litecoin (LTC)</option>
        <option value="usdt">Tether (USDT)</option>
      </Select>
      {isUsdt && (
        <Select label={t("studio.forms.crypto.networkLabel", {}, "USDT Network")} value={data.network} onChange={(e: any) => set('network', e.target.value as UsdtNetwork)}>
          <option value="TRC-20">TRC-20 (Tron — T...)</option>
          <option value="ERC-20">ERC-20 (Ethereum — 0x...)</option>
          <option value="Solana">Solana (SPL — Base58)</option>
        </Select>
      )}
      <Input label={t("studio.forms.crypto.addressLabel")} placeholder={addrPlaceholder} value={data.addr} onChange={(e: any) => set('addr', e.target.value)} />
      {isUsdt && (
        <p className={`text-[11px] font-medium leading-snug ${showUsdtInvalid ? 'text-error' : 'text-on-surface-variant'}`}>
          {showUsdtInvalid
            ? t("studio.forms.crypto.usdtInvalidAddr", { network: data.network }, `Address does not match standard ${data.network} wallet format.`)
            : t("studio.forms.crypto.usdtPlainNote", { network: data.network }, `Encodes plain ${data.network} wallet address only for safe cross-wallet scanning.`)}
        </p>
      )}
      {!isUsdt && (
        <Input label={t("studio.forms.crypto.amountLabel")} type="number" step="0.00000001" placeholder="0.05" value={data.amount} onChange={(e: any) => set('amount', e.target.value)} />
      )}
    </div>
  );
};

export const PaypalForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const parsePaypal = (str: string) => {
    const match = str.match(/paypal\.me\/([^/]+)\/?([^/]*)/i);
    return match ? { user: match[1], amount: match[2] } : { user: '', amount: '' };
  };
  const [user, setUser] = useState(parsePaypal(settings.contentData).user);
  const [amount, setAmount] = useState(parsePaypal(settings.contentData).amount);
  
  useEffect(() => {
    updateSettings({ contentData: `https://paypal.me/${user}${amount ? `/${amount}` : ''}` });
  }, [user, amount]);

  return (
    <div className="space-y-3">
      <Input label={t("studio.forms.paypal.userLabel")} placeholder="username" value={user} onChange={(e: any) => setUser(e.target.value)} />
      <Input label={t("studio.forms.paypal.amountLabel")} type="number" placeholder="50.00" value={amount} onChange={(e: any) => setAmount(e.target.value)} />
    </div>
  );
};

export const AppStoreForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  return <Input label={t("studio.forms.appstore.label")} type="url" placeholder="https://apps.apple.com/..." value={settings.contentData} onChange={(e: any) => updateSettings({ contentData: e.target.value })} />;
};

export const GooglePlayForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  return <Input label={t("studio.forms.googleplay.label")} type="url" placeholder="https://play.google.com/store/apps/details?id=..." value={settings.contentData} onChange={(e: any) => updateSettings({ contentData: e.target.value })} />;
};

export const SocialForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  
  const platforms: Record<string, string> = {
    'instagram': 'https://instagram.com/',
    'facebook': 'https://facebook.com/',
    'x': 'https://x.com/',
    'linkedin': 'https://linkedin.com/in/',
    'youtube': 'https://youtube.com/@',
    'tiktok': 'https://tiktok.com/@',
    'snapchat': 'https://snapchat.com/add/',
    'pinterest': 'https://pinterest.com/',
    'reddit': 'https://reddit.com/user/',
    'github': 'https://github.com/',
    'discord': 'https://discord.gg/',
    'telegram': 'https://t.me/',
    'threads': 'https://threads.net/@',
    'twitch': 'https://twitch.tv/',
    'spotify': 'https://open.spotify.com/user/'
  };

  const parseSocial = (str: string) => {
    for (const [key, prefix] of Object.entries(platforms)) {
      if (str.startsWith(prefix)) return { platform: key, handle: str.replace(prefix, '') };
    }
    return { platform: 'instagram', handle: '' };
  };

  const [data, setData] = useState(parseSocial(settings.contentData));

  useEffect(() => {
    updateSettings({ contentData: `${platforms[data.platform]}${data.handle}` });
  }, [data]);

  const set = (k: keyof typeof data, v: string) => setData(p => ({ ...p, [k]: v }));

  return (
    <div className="space-y-3">
      <Select label={t("studio.forms.social.platformLabel")} value={data.platform} onChange={(e: any) => set('platform', e.target.value)}>
        <option value="instagram">Instagram</option>
        <option value="facebook">Facebook</option>
        <option value="x">X (Twitter)</option>
        <option value="linkedin">LinkedIn</option>
        <option value="youtube">YouTube</option>
        <option value="tiktok">TikTok</option>
        <option value="snapchat">Snapchat</option>
        <option value="pinterest">Pinterest</option>
        <option value="reddit">Reddit</option>
        <option value="github">GitHub</option>
        <option value="discord">Discord</option>
        <option value="telegram">Telegram</option>
        <option value="threads">Threads</option>
        <option value="twitch">Twitch</option>
        <option value="spotify">Spotify</option>
      </Select>
      <Input label={t("studio.forms.social.handleLabel")} placeholder={t("studio.forms.social.handlePlaceholder")} value={data.handle} onChange={(e: any) => set('handle', e.target.value)} />
    </div>
  );
};

/**
 * Resolves a pasted Google Place ID (ChIJ...) or full Google/g.page review URL
 * into a ready-to-scan review URL.
 */
export function buildGoogleReviewUrl(rawInput: string): string {
  const trimmed = (rawInput || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const cleanId = trimmed.replace(/^placeid:/i, "").trim();
  if (!cleanId) return "";
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(cleanId)}`;
}

export const GoogleReviewForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();

  const extractDisplayValue = (url: string) => {
    const match = (url || "").match(/search\.google\.com\/local\/writereview\?placeid=([^&]+)/i);
    if (match) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return match[1];
      }
    }
    return url || "";
  };

  const [inputVal, setInputVal] = useState(() => extractDisplayValue(settings.contentData));

  useEffect(() => {
    const resolved = buildGoogleReviewUrl(inputVal);
    if (resolved !== settings.contentData) {
      updateSettings({ contentData: resolved });
    }
  }, [inputVal]);

  const resolvedUrl = buildGoogleReviewUrl(inputVal);

  return (
    <div className="space-y-3">
      <Input
        label={t("studio.forms.googleReview.inputLabel", {}, "Google Place ID or Review Link")}
        placeholder={t("studio.forms.googleReview.placeholder", {}, "ChIJN1t_tDeuEmsRUsoyG83frY4 or https://g.page/r/...")}
        value={inputVal}
        onChange={(e: any) => setInputVal(e.target.value)}
      />
      <p className="text-xs text-on-surface-variant leading-relaxed">
        {t(
          "studio.forms.googleReview.hint",
          {},
          "Paste a Google Place ID (starts with ChIJ...) to build a direct 5-star review link, or paste your full Google Business review URL."
        )}
      </p>
      {resolvedUrl && (
        <div className="p-2.5 rounded-lg bg-surface-container border border-outline-variant text-xs break-all">
          <span className="font-semibold text-on-surface mr-1.5">
            {t("studio.forms.googleReview.resolvedLabel", {}, "Target URL:")}
          </span>
          <span className="font-mono text-primary">{resolvedUrl}</span>
        </div>
      )}
    </div>
  );
};

export const SepaForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [iban, setIban] = useState("");
  const [bic, setBic] = useState("");
  const [amountEur, setAmountEur] = useState("");
  const [purposeCode, setPurposeCode] = useState("");
  const [structuredRef, setStructuredRef] = useState("");
  const [remittanceText, setRemittanceText] = useState("");

  const result = buildEpcSepaPayload({
    beneficiaryName,
    iban,
    bic,
    amountEur,
    purposeCode,
    structuredRef,
    remittanceText,
  });

  const hasAnyInput = Boolean(
    beneficiaryName.trim() ||
      iban.trim() ||
      bic.trim() ||
      amountEur.trim() ||
      purposeCode.trim() ||
      structuredRef.trim() ||
      remittanceText.trim()
  );

  useEffect(() => {
    const next = result.valid ? result.payload : "";
    if (next !== settings.contentData) {
      updateSettings({ contentData: next });
    }
  }, [result.valid, result.payload]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t("studio.forms.sepa.recipientLabel", {}, "Beneficiary Name")}
          placeholder={t("studio.forms.sepa.recipientPlaceholder", {}, "ACME GmbH")}
          maxLength={70}
          value={beneficiaryName}
          onChange={(e: any) => setBeneficiaryName(e.target.value)}
        />
        <Input
          label={t("studio.forms.sepa.ibanLabel", {}, "IBAN")}
          placeholder={t("studio.forms.sepa.ibanPlaceholder", {}, "DE89 3704 0044 0532 0130 00")}
          value={iban}
          onChange={(e: any) => setIban(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label={t("studio.forms.sepa.amountLabel", {}, "Amount EUR (Optional)")}
          placeholder={t("studio.forms.sepa.amountPlaceholder", {}, "42.50")}
          value={amountEur}
          onChange={(e: any) => setAmountEur(e.target.value)}
        />
        <Input
          label={t("studio.forms.sepa.bicLabel", {}, "BIC (Optional)")}
          placeholder={t("studio.forms.sepa.bicPlaceholder", {}, "COBADEFFXXX")}
          maxLength={11}
          value={bic}
          onChange={(e: any) => setBic(e.target.value)}
        />
        <Input
          label={t("studio.forms.sepa.purposeLabel", {}, "Purpose Code (Optional)")}
          placeholder={t("studio.forms.sepa.purposePlaceholder", {}, "GDDS")}
          maxLength={4}
          value={purposeCode}
          onChange={(e: any) => setPurposeCode(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t("studio.forms.sepa.refLabel", {}, "Structured Reference (Optional)")}
          placeholder={t("studio.forms.sepa.refPlaceholder", {}, "RF18539007547034")}
          maxLength={35}
          value={structuredRef}
          onChange={(e: any) => setStructuredRef(e.target.value)}
        />
        <Input
          label={t("studio.forms.sepa.remittanceLabel", {}, "Remittance Text (Optional)")}
          placeholder={t("studio.forms.sepa.remittancePlaceholder", {}, "Invoice 2026-104")}
          maxLength={140}
          value={remittanceText}
          onChange={(e: any) => setRemittanceText(e.target.value)}
        />
      </div>

      {hasAnyInput && result.errorKey && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {t(`studio.forms.sepa.errors.${result.errorKey}`, { bytes: result.byteLength })}
        </p>
      )}

      {result.valid && (
        <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant bg-surface-container px-2.5 py-1.5 rounded border border-outline-variant">
          <span>BCD v002 · SCT</span>
          <span>{t("studio.forms.sepa.byteCount", { bytes: result.byteLength }, `${result.byteLength} / 331 B`)}</span>
        </div>
      )}

      {settings.error_correction === "L" && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          {t("studio.forms.sepa.eccHint", {}, "EPC069-12 recommends Error Correction Level M (15%) or higher.")}
        </p>
      )}
    </div>
  );
};

export const PixForm = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [keyKind, setKeyKind] = useState<PixKeyKind>("auto");
  const [pixKey, setPixKey] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [merchantCity, setMerchantCity] = useState("");
  const [amountBrl, setAmountBrl] = useState("");
  const [txid, setTxid] = useState("");
  const [description, setDescription] = useState("");

  const result = buildPixEmvCoPayload({
    pixKey,
    keyKind,
    merchantName,
    merchantCity,
    amountBrl,
    txid,
    description,
  });

  const hasAnyInput = Boolean(
    pixKey.trim() ||
      merchantName.trim() ||
      merchantCity.trim() ||
      amountBrl.trim() ||
      txid.trim() ||
      description.trim()
  );

  useEffect(() => {
    const next = result.valid ? result.payload : "";
    if (next !== settings.contentData) {
      updateSettings({ contentData: next });
    }
  }, [result.valid, result.payload]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select
          label={t("studio.forms.pix.keyTypeLabel", {}, "Pix Key Type")}
          value={keyKind}
          onChange={(e: any) => setKeyKind(e.target.value as PixKeyKind)}
        >
          <option value="auto">{t("studio.forms.pix.keyTypes.auto", {}, "Auto-detect")}</option>
          <option value="cpf">{t("studio.forms.pix.keyTypes.cpf", {}, "CPF")}</option>
          <option value="cnpj">{t("studio.forms.pix.keyTypes.cnpj", {}, "CNPJ")}</option>
          <option value="email">{t("studio.forms.pix.keyTypes.email", {}, "Email")}</option>
          <option value="phone">{t("studio.forms.pix.keyTypes.phone", {}, "Phone (+55)")}</option>
          <option value="evp">{t("studio.forms.pix.keyTypes.evp", {}, "Random Key (EVP)")}</option>
        </Select>
        <div className="sm:col-span-2">
          <Input
            label={t("studio.forms.pix.keyLabel", {}, "Pix Key")}
            placeholder={t("studio.forms.pix.keyPlaceholder", {}, "Email, +55 phone, CPF, CNPJ, or EVP")}
            value={pixKey}
            onChange={(e: any) => setPixKey(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t("studio.forms.pix.merchantLabel", {}, "Merchant / Recipient Name")}
          placeholder={t("studio.forms.pix.merchantPlaceholder", {}, "Loja Exemplo")}
          maxLength={25}
          value={merchantName}
          onChange={(e: any) => setMerchantName(e.target.value)}
        />
        <Input
          label={t("studio.forms.pix.cityLabel", {}, "City")}
          placeholder={t("studio.forms.pix.cityPlaceholder", {}, "Sao Paulo")}
          maxLength={15}
          value={merchantCity}
          onChange={(e: any) => setMerchantCity(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label={t("studio.forms.pix.amountLabel", {}, "Amount BRL (Optional)")}
          placeholder={t("studio.forms.pix.amountPlaceholder", {}, "29.90")}
          value={amountBrl}
          onChange={(e: any) => setAmountBrl(e.target.value)}
        />
        <Input
          label={t("studio.forms.pix.txidLabel", {}, "TXID (Optional)")}
          placeholder={t("studio.forms.pix.txidPlaceholder", {}, "Pedido01")}
          maxLength={25}
          value={txid}
          onChange={(e: any) => setTxid(e.target.value)}
        />
        <Input
          label={t("studio.forms.pix.descLabel", {}, "Note (Optional)")}
          placeholder={t("studio.forms.pix.descPlaceholder", {}, "Mesa 04")}
          maxLength={40}
          value={description}
          onChange={(e: any) => setDescription(e.target.value)}
        />
      </div>

      {hasAnyInput && result.errorKey && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {t(`studio.forms.pix.errors.${result.errorKey}`)}
        </p>
      )}

      {result.valid && (
        <div className="p-2.5 rounded-lg bg-surface-container border border-outline-variant text-xs break-all font-mono text-on-surface-variant">
          {t(
            "studio.forms.pix.normalizedPreview",
            { kind: result.detectedKind.toUpperCase(), key: result.normalizedKey },
            `Static BR Code (${result.detectedKind.toUpperCase()}): ${result.normalizedKey}`
          )}
        </div>
      )}
    </div>
  );
};

export const Gs1Form = () => {
  const { t } = useTranslation();
  const { settings, updateSettings } = useQRStore();
  const [gtin, setGtin] = useState("");
  const [resolverDomain, setResolverDomain] = useState("https://id.gs1.org");
  const [lot, setLot] = useState("");
  const [serial, setSerial] = useState("");
  const [expiryYymmdd, setExpiryYymmdd] = useState("");

  const result = buildGs1DigitalLinkPayload({
    gtin,
    resolverDomain,
    lot,
    serial,
    expiryYymmdd,
  });

  const hasAnyInput = Boolean(
    gtin.trim() || lot.trim() || serial.trim() || expiryYymmdd.trim()
  );

  useEffect(() => {
    const next = result.valid ? result.payload : "";
    if (next !== settings.contentData) {
      updateSettings({ contentData: next });
    }
  }, [result.valid, result.payload]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t("studio.forms.gs1.gtinLabel", {}, "GTIN / EAN / UPC (8, 12, 13, or 14 digits)")}
          placeholder={t("studio.forms.gs1.gtinPlaceholder", {}, "4006381333931")}
          maxLength={18}
          value={gtin}
          onChange={(e: any) => setGtin(e.target.value)}
        />
        <Input
          label={t("studio.forms.gs1.domainLabel", {}, "Resolver Domain")}
          placeholder={t("studio.forms.gs1.domainPlaceholder", {}, "https://id.gs1.org")}
          value={resolverDomain}
          onChange={(e: any) => setResolverDomain(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label={t("studio.forms.gs1.lotLabel", {}, "Batch / Lot AI (10)")}
          placeholder={t("studio.forms.gs1.lotPlaceholder", {}, "LOT2026A")}
          maxLength={20}
          value={lot}
          onChange={(e: any) => setLot(e.target.value)}
        />
        <Input
          label={t("studio.forms.gs1.serialLabel", {}, "Serial AI (21)")}
          placeholder={t("studio.forms.gs1.serialPlaceholder", {}, "SN10024")}
          maxLength={20}
          value={serial}
          onChange={(e: any) => setSerial(e.target.value)}
        />
        <Input
          label={t("studio.forms.gs1.expiryLabel", {}, "Expiry YYMMDD (17)")}
          placeholder={t("studio.forms.gs1.expiryPlaceholder", {}, "271231")}
          maxLength={6}
          value={expiryYymmdd}
          onChange={(e: any) => setExpiryYymmdd(e.target.value)}
        />
      </div>

      {hasAnyInput && result.errorKey && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {t(`studio.forms.gs1.errors.${result.errorKey}`)}
        </p>
      )}

      {result.valid && (
        <div className="p-2.5 rounded-lg bg-surface-container border border-outline-variant text-xs break-all font-mono text-on-surface-variant">
          <span className="font-semibold text-on-surface mr-1.5">
            {t("studio.forms.gs1.previewLabel", { gtin14: result.gtin14 }, `GTIN-14 (${result.gtin14}):`)}
          </span>
          <span className="text-primary">{result.payload}</span>
        </div>
      )}
    </div>
  );
};
