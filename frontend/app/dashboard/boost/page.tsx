// Inside frontend/app/dashboard/boost/page.tsx
// Change the title:
<h1 className="...">Account Boosting</h1>
<p className="...">Grow your followers, likes, and engagement.</p>

// Change the icon and banner color:
<TrendingUp className="h-8 w-8 text-blue-500" />
<div className="bg-blue-950/50 border border-blue-900 ...">

// Change the form submission:
await requestMutation.mutateAsync({
  type: 'Boosting',
  platform,
  details,
  whatsappNumber: whatsapp,
});

// Change the button color:
<Button ... className="w-full bg-blue-600 hover:bg-blue-700 ...">
