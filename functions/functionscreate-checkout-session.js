export async function onRequestPost(context) {
  const stripeSecretKey = context.env.STRIPE_SECRET_KEY;
  const origin = new URL(context.request.url).origin;

  if (!stripeSecretKey) {
    return new Response(
      JSON.stringify({ error: "STRIPE_SECRET_KEY が未設定です。" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const bodyJson = await context.request.json();
  const items = bodyJson.items || [];

  // サーバ側の商品マスタ
  // 学習用なので index.html と同じ内容をここにも持つ
  const PRODUCT_MASTER = {
    coffee: { name: "コーヒー", unit_amount: 450 },
    sandwich: { name: "サンドイッチ", unit_amount: 780 },
    cake: { name: "ケーキ", unit_amount: 620 }
  };

  // line_items を生成
  const params = new URLSearchParams();
  params.append("mode", "payment");
  params.append("success_url", `${origin}/success.html`);
  params.append("cancel_url", `${origin}/`);

  items.forEach((item, index) => {
    const master = PRODUCT_MASTER[item.productId];
    if (!master) return;

    params.append(`line_items[${index}][price_data][currency]`, "jpy");
    params.append(`line_items[${index}][price_data][product_data][name]`, master.name);
    params.append(`line_items[${index}][price_data][unit_amount]`, String(master.unit_amount));
    params.append(`line_items[${index}][quantity]`, String(item.quantity));

    // Checkout 側でも数量変更可能にする
    params.append(`line_items[${index}][adjustable_quantity][enabled]`, "true");
    params.append(`line_items[${index}][adjustable_quantity][minimum]`, "0");
    params.append(`line_items[${index}][adjustable_quantity][maximum]`, "10");
  });

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${stripeSecretKey}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params
  });

  const stripeData = await stripeRes.json();

  if (!stripeRes.ok) {
    return new Response(JSON.stringify(stripeData), {
      status: stripeRes.status,
      headers: { "Content-Type": "application/json" }
    });
  }

  return new Response(
    JSON.stringify({ url: stripeData.url }),
    { headers: { "Content-Type": "application/json" } }
  );
}