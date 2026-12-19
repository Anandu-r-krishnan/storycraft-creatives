"""Writes the app page for tests: the pretend desktop first, and window.__t to reach the app's own functions."""
import os, re, shutil, sys
out = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', 'tools'))
from join import join
s = join()
ids = re.findall(r' id="([^"$]+)"', s[:s.index('<script>\n{')]); dup = sorted({i for i in ids if ids.count(i) > 1})
if dup: sys.exit('The same id is used twice: ' + ', '.join(dup))
i = s.index('<script>\n{'); j = s.index('</script>', i); k = s.rindex('}', i, j)
live = 'agWin agAsks agDone leads touches payables bEdit ntPages ntOpen ntDirty ntReady ready mode shoots months invoices receipts staffPays quotes costs profiles business pending bState fs desk salaries staff'.split()
fn = 'agHZip agH agHLoad agHPush agUndo agWhyNot agHDraw agHList ntDay openBillEdit bLocked billFile agPoll agOpen agBegin calMenu AGO openForm openLead ntKids ntDue ntCalDays calItems drawCal ntBrief ntSetVal ntNewRow ntTreeRows ntNo ntNamed ntInbox ntStatic ntFixCols ntFlat ntMakeCols ntToSync ntEmbed ntFrameOk ntShowWeb ntOut1 ntBtnRun ntDoneIt ntWaits ntPdfDoc ntPdf ntStep ntTurn ntBlocks ntMenu ntMove drawReminders remItems ntOfClient ntOfJob ntRename ntPoll srFind ntZipFiles ntUnzip zipMake zipRead importZip ntNew ntGet ntGo ntLoad ntPull ntPush ntTouch ntFlushAll ntClean ntFromMd ntToMd ntCalc ntNewDb ntVal ntPlain ntShown ntCsvAdd ntCsvText ntCopy ntPurge ntBin ntLive ntRows ntDrop ntDraw ntFind ntFromTpl ntMovePage ntMoveTo ntBlk ntOlder commit apply load syncNow trySync render uid today stCode isIntra posOf clients clientBalance owedItems overdueOf reminderText raiseBy raiseLim raiseItems dueItems openBill openRaise bpicks btick bbuild showView planOf planOwed monthsOf gstr1 ledger nextNo addDays goOffline lp applyAlloc staffApply ageOf drafts shellCheck rsOpen norm openJob billedIn monthBilled statementRows raiseOf remindNow openReceipt openClientPage openProfile openQuote openTouch openStatement billMath billPlan raiseItem bfill mEnd jobParts clientMoney owedAll moneyCards billMoney billState billStep billNo strike billMsg openSend showBill payWord nextStep payBill rcsel rcLines idWarn ownWarn libs invoicePdf billImages pdfPics bxSet logoData metaBase renewBill oldDetails fmt inr profOf remBtns TXT LDEF BDEF BF ORD LOOKS LOOKK receiptPdf staffPdf statementPdf buildPdf caPdf caBook sampleDoc bizNow ordRead ordOn ordStd startAt cleanPreviews findSets nextRc nextPv costVoucher wkHeads soonItems remItems SETS KEEPB billDue openStaffPay openEmployees openAttDay slipPdf attOf empInfo salAt skey spcalc dedOf'.split() + (os.environ.get('EXTRA', '').split())
hook = 'window.__t={' + ','.join('get %s(){return %s}' % (n, n) for n in live) + ',get B(){return B()},files:window.__files,' + ','.join(fn) + '};\n'
s = s[:k] + hook + s[k:]
s = s.replace('<head>', '<head><script src="mock.js"></script>', 1)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(s)
for f in ('mock.js', 'seed.json'): shutil.copy(os.path.join(here, f), out)
