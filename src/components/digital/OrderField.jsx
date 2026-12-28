import React, { useState } from "react";
import { useT } from "../../i18n/useT";
import { compressImageToDataUrl } from "../../services/inviteMediaUpload";

// 16px text: iOS zooms into smaller inputs
const inputClass =
  "block min-h-[48px] w-full min-w-0 appearance-none rounded-[5px] border bg-white px-4 py-3 text-left font-glacial text-[16px] leading-[22px] text-[#4B4242] outline-none transition focus:border-lw-primary focus:ring-1 focus:ring-lw-primary";

const INPUT_PROPS = {
  text: { type: "text" },
  address: { type: "text" },
  date: { type: "date" },
  time: { type: "time" },
  url: { type: "url", inputMode: "url", autoCapitalize: "none", placeholder: "https://" },
};

function ImageInput({ id, value, onChange }) {
  const t = useT();
  const [failed, setFailed] = useState(false);

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      onChange(await compressImageToDataUrl(file, { maxEdge: 1000 }));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {value ? <img src={value} alt="" className="size-16 rounded-[5px] object-cover" /> : null}
      <span className="relative inline-flex min-h-[44px] items-center overflow-hidden rounded-full border border-lw-primary px-5 text-[14px] font-bold text-lw-primary focus-within:ring-2 focus-within:ring-lw-primary focus-within:ring-offset-2">
        {t(value ? "order.image.replace" : "order.image.choose")}
        <input
          id={id}
          type="file"
          accept="image/*"
          onChange={pick}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        />
      </span>
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="min-h-[44px] px-2 text-[14px] underline underline-offset-4"
        >
          {t("order.image.remove")}
        </button>
      ) : null}
      {failed ? (
        <p role="alert" className="w-full text-[14px] text-lw-primary">
          {t("error.image_invalid")}
        </p>
      ) : null}
    </div>
  );
}

/** One field of the order form, rendered from its schema entry. */
function OrderField({ field, value, error, min, onChange, onBlur }) {
  const t = useT();
  const id = `order-${field.key}`;
  const errorId = `${id}-error`;
  const countId = `${id}-count`;
  const showCount = field.type === "textarea";
  const describedBy =
    [error && errorId, showCount && countId].filter(Boolean).join(" ") || undefined;

  const shared = {
    id,
    value,
    required: field.required,
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy,
    onChange: (e) => onChange(e.target.value),
    onBlur,
    className: `${inputClass} ${error ? "border-lw-primary" : "border-[#A19A9A]"}`,
  };

  let control;
  if (field.type === "image") {
    control = <ImageInput id={id} value={value} onChange={onChange} />;
  } else if (field.type === "textarea") {
    control = <textarea rows={3} {...shared} />;
  } else {
    control = <input {...INPUT_PROPS[field.type]} min={min} autoComplete="off" {...shared} />;
  }

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3 text-[14px]">
        <span className="font-bold">
          {t(field.labelKey)}
          {field.required ? (
            <span aria-hidden className="text-lw-primary">
              {" *"}
            </span>
          ) : null}
        </span>
        {field.required ? null : (
          <span className="text-[#78716C]">{t("order.field.optional")}</span>
        )}
      </label>
      {control}
      {error || showCount ? (
        <div className="mt-1 flex justify-between gap-3 text-[14px] leading-5">
          {error ? (
            <p id={errorId} className="text-lw-primary">
              {t(error.key, error.values)}
            </p>
          ) : null}
          {showCount ? (
            <p id={countId} className="ml-auto shrink-0 text-[#78716C]">
              {value.trim().length}/{field.maxLength}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default OrderField;
