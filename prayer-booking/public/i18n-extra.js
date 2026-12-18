// Crowd levels, "Are you here?" and change-slot texts
Object.assign(I18N.en, {
  lvTitle: 'Expected crowd', lvRed: 'Busy', lvOrange: 'Moderate', lvGreen: 'Quiet',
  mAskTitle: 'Are you here?', mHere: 'I am here', mNo: 'NO', mHereThanks: 'Thank you! Welcome. 🙏',
  mNoMsg: 'No problem. Choose a new time for your booking below.',
  mChange: 'Change my slot', mChangeTitle: 'Choose a new slot', mConfirmChange: 'Move my booking here', mChanged: 'Your booking has been changed.',
  mNoSlots: 'No other slots are open right now. Please check back soon.', mBack: 'Back', mCurrent: 'Your current slot',
});
Object.assign(I18N.ml, {
  lvTitle: 'പ്രതീക്ഷിക്കുന്ന തിരക്ക്', lvRed: 'തിരക്ക് കൂടുതൽ', lvOrange: 'മിതമായ തിരക്ക്', lvGreen: 'തിരക്ക് കുറവ്',
  mAskTitle: 'നിങ്ങൾ എത്തിയോ?', mHere: 'ഞാൻ എത്തി', mNo: 'ഇല്ല', mHereThanks: 'നന്ദി! സ്വാഗതം. 🙏',
  mNoMsg: 'സാരമില്ല. നിങ്ങളുടെ ബുക്കിംഗിന് താഴെ ഒരു പുതിയ സമയം തിരഞ്ഞെടുക്കുക.',
  mChange: 'എന്റെ സമയം മാറ്റുക', mChangeTitle: 'പുതിയ സമയം തിരഞ്ഞെടുക്കുക', mConfirmChange: 'എന്റെ ബുക്കിംഗ് ഇവിടേക്ക് മാറ്റുക', mChanged: 'നിങ്ങളുടെ ബുക്കിംഗ് മാറ്റി.',
  mNoSlots: 'ഇപ്പോൾ മറ്റ് ഒഴിവുള്ള സമയങ്ങളില്ല. കുറച്ചു കഴിഞ്ഞ് വീണ്ടും നോക്കുക.', mBack: 'പിന്നോട്ട്', mCurrent: 'നിങ്ങളുടെ നിലവിലെ സമയം',
});

Object.assign(I18N.en, {
  slotsAvail: (n, total) => `${n} of ${total} slot${total > 1 ? 's' : ''} available`,
  slotsFree: (n) => (n === 1 ? '1 slot available' : `${n} slots available`),
  dayFree: (n, spots) => `${n} slot${n === 1 ? '' : 's'} available on this day (${spots} seat${spots === 1 ? '' : 's'})`,
});
Object.assign(I18N.ml, {
  slotsAvail: (n, total) => `${total} സമയങ്ങളിൽ ${n} ഒഴിവുണ്ട്`,
  slotsFree: (n) => `${n} സമയം ഒഴിവുണ്ട്`,
  dayFree: (n, spots) => `ഈ ദിവസം ${n} സമയങ്ങൾ ഒഴിവുണ്ട് (${spots} സീറ്റ്)`,
});

Object.assign(I18N.en, {
  place: 'Post office', placePh: 'Type a post office name or PIN code', errPlace: 'Please choose or type your post office.',
  poHint: 'Type at least 2 letters of the post office name, or its PIN code.', poNone: 'No post office found. You can keep what you typed.',
});
Object.assign(I18N.ml, {
  place: 'പോസ്റ്റ് ഓഫീസ്', placePh: 'പോസ്റ്റ് ഓഫീസിന്റെ പേര് അല്ലെങ്കിൽ പിൻകോഡ് ടൈപ്പ് ചെയ്യുക', errPlace: 'നിങ്ങളുടെ പോസ്റ്റ് ഓഫീസ് തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
  poHint: 'പോസ്റ്റ് ഓഫീസിന്റെ പേരിലെ രണ്ട് അക്ഷരമെങ്കിലും, അല്ലെങ്കിൽ പിൻകോഡ് ടൈപ്പ് ചെയ്യുക.', poNone: 'പോസ്റ്റ് ഓഫീസ് കണ്ടെത്തിയില്ല. നിങ്ങൾ ടൈപ്പ് ചെയ്തത് തന്നെ നൽകാം.',
});
