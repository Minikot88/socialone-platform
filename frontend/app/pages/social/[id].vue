<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { formatMinorUnits } from "~/utils/money";
import { socialQuantityBounds } from "~/utils/social-quantity";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
type Variant = {
  id: string;
  name: string;
  min_quantity?: number;
  max_quantity?: number;
  quantity_step?: number;
  conditions?: string;
  estimated_delivery?: string;
  fromCatalogPricesVariantId?: Array<{
    currency_code: string;
    retail_minor: string;
  }>;
};
type Service = {
  id: string;
  name: string;
  description?: string;
  fromSocialServiceDetailsProductId?: {
    min_quantity: number;
    max_quantity: number;
  };
  fromCatalogProductVariantsProductId: Variant[];
};
type Field = {
  field_key: string;
  label: string;
  required: boolean;
  value_type?: string;
  validation?: Record<string, unknown>;
};
type Requirement = { fields?: Field[] } | Field[];
type Check = { valid: boolean; errors?: Record<string, string> };
type Price = { currency_code: string; retail_minor: string; quantity: string };
const { data, status, error, refresh } = await useAsyncData<Service>(
  `social-detail:${id.value}`,
  () =>
    $api.getJson<Service>(`v1/social/services/${encodeURIComponent(id.value)}`),
  { watch: [id] },
);
const selected = ref("");
const selectedVariant = computed(() =>
  data.value?.fromCatalogProductVariantsProductId.find(
    (variant) => variant.id === selected.value,
  ),
);
const quantityBounds = computed(() =>
  socialQuantityBounds(
    selectedVariant.value,
    data.value?.fromSocialServiceDetailsProductId?.max_quantity,
  ),
);
watch(
  data,
  (value) => {
    if (value && !selected.value)
      selected.value = value.fromCatalogProductVariantsProductId[0]?.id ?? "";
  },
  { immediate: true },
);
const {
  data: requirements,
  status: reqStatus,
  error: reqError,
  refresh: refreshRequirements,
} = await useAsyncData<Requirement>(
  () => `social-inputs:${selected.value}`,
  () =>
    selected.value
      ? $api.getJson<Requirement>(
          `v1/social/variants/${encodeURIComponent(selected.value)}/input-requirements`,
        )
      : Promise.resolve({ fields: [] }),
  { watch: [selected] },
);
const fields = computed(() =>
  Array.isArray(requirements.value)
    ? requirements.value
    : (requirements.value?.fields ?? []),
);
const values = reactive<Record<string, string>>({});
const quantity = ref("1");
const validation = ref<Check | null>(null);
const price = ref<Price | null>(null);
const formError = ref("");
const busy = ref(false);
function money(x: Price) {
  return formatMinorUnits(x.retail_minor, x.currency_code);
}
async function validateAndPreview() {
  if (!selected.value) return;
  busy.value = true;
  formError.value = "";
  validation.value = null;
  price.value = null;
  try {
    const result = await $api.postJson<
      { quantity: string; values: Record<string, unknown> },
      Check
    >(
      `v1/social/variants/${encodeURIComponent(selected.value)}/input-validation`,
      { quantity: quantity.value, values: { ...values } },
    );
    validation.value = result;
    if (result.valid)
      price.value = await $api.postJson<
        { quantity: string; currency_code: string },
        Price
      >(
        `v1/social/variants/${encodeURIComponent(selected.value)}/price-preview`,
        { quantity: quantity.value, currency_code: "THB" },
      );
  } catch (e) {
    formError.value =
      e instanceof ApiRequestError
        ? "ข้อมูลหรือราคาปัจจุบันยังตรวจสอบไม่ได้"
        : "เชื่อมต่อระบบไม่ได้";
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/social">บริการโซเชียล</NuxtLink> / รายละเอียดบริการ
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">
      รายละเอียดบริการโซเชียล
    </h1>
    <div v-if="status === 'pending'" class="state-panel">
      กำลังโหลดรายละเอียด…
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "ไม่พบบริการที่เปิดเผย"
          : "โหลดบริการไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data"
      ><h1 class="page-title">{{ data.name }}</h1>
      <p class="page-intro">{{ data.description }}</p>
      <div class="social-layout">
        <section class="variant-panel">
          <h2>เลือกรูปแบบบริการ</h2>
          <label
            v-for="variant in data.fromCatalogProductVariantsProductId"
            :key="variant.id"
            class="variant-choice"
            ><input v-model="selected" type="radio" :value="variant.id"><span
              ><strong>{{ variant.name }}</strong
              ><small
                >{{ variant.min_quantity ?? 1 }}–{{
                  variant.max_quantity ??
                  data.fromSocialServiceDetailsProductId?.max_quantity ??
                  1
                }}
                · ขั้น {{ variant.quantity_step ?? 1 }}</small
              ></span
            ></label
          >
          <p
            v-if="!data.fromCatalogProductVariantsProductId.length"
            class="disabled-note"
          >
            ยังไม่มีรูปแบบที่พร้อมขาย
          </p>
        </section>
        <form
          v-if="selected"
          class="input-panel"
          @submit.prevent="validateAndPreview"
        >
          <h2>รายละเอียดคำขอ</h2>
          <label class="form-field"
            >จำนวน<input
              v-model="quantity"
              type="number"
              :min="quantityBounds.min"
              :max="quantityBounds.max"
              :step="quantityBounds.step"
              required
          ></label>
          <div v-if="reqStatus === 'pending'" class="state-panel">
            กำลังโหลดข้อมูลที่ต้องกรอก…
          </div>
          <div v-else-if="reqError" class="state-panel error-panel" role="alert">
            โหลดข้อกำหนดไม่สำเร็จ
            <button
              type="button"
              class="button-secondary"
              @click="refreshRequirements()"
            >
              ลองอีกครั้ง
            </button>
          </div>
          <label
            v-for="field in fields"
            :key="field.field_key"
            class="form-field"
            >{{ field.label
            }}<input
              v-model="values[field.field_key]"
              :required="field.required"
              :type="
                field.value_type === 'integer' ? 'number' : 'text'
              " ></label
          ><button class="form-submit" :disabled="busy || !fields.length">
            {{ busy ? "กำลังตรวจสอบ…" : "ตรวจข้อมูลและดูราคา" }}
          </button>
          <p v-if="validation?.valid" class="form-success">ข้อมูลผ่านการตรวจสอบ</p>
          <ul v-if="validation?.errors" class="form-error" role="alert">
            <li v-for="(text, key) in validation.errors" :key="key">
              {{ key }}: {{ text }}
            </li>
          </ul>
          <p v-if="price" class="price-result">
            ราคาประมาณ: <strong>{{ money(price) }}</strong>
          </p>
          <p v-if="formError" class="form-error" role="alert">
            {{ formError }}
          </p>
          <div class="disabled-note">
            ส่งคำสั่งซื้อยังปิดอยู่ ไม่มีการสร้าง Order หรือหักเงิน
          </div>
        </form>
      </div></template
    >
  </section>
</template>
<style scoped>
.social-layout {
  display: grid;
  grid-template-columns: minmax(220px, 0.8fr) 1.2fr;
  gap: 14px;
  margin-top: 18px;
}
.variant-panel,
.input-panel {
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface);
}
.variant-choice {
  display: flex;
  gap: 9px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid var(--border);
}
.variant-choice span {
  display: grid;
  gap: 4px;
}
.variant-choice small {
  color: var(--muted);
}
.input-panel .form-field input {
  width: 100%;
  height: 40px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.price-result {
  padding: 12px;
  background: var(--surface-soft);
  border-radius: 8px;
}
.form-error {
  color: #b42318;
}
.form-success {
  color: #176b45;
}
@media (max-width: 720px) {
  .social-layout {
    grid-template-columns: 1fr;
  }
}
</style>
