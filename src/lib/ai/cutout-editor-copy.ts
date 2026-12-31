import { createLocaleTable } from '@/lib/locale-table';

/** Copy for the cutout touch-up brush. */
export const getCutoutCopy = createLocaleTable({
  edit: ['Touch up', 'Retocar', 'Retocar', 'Retoucher', 'Nachbessern', '手直し', 'Ritocca', 'Bijwerken'],
  hint: ['Paint over the image to erase leftover background or bring back missing parts.', 'Pinte sobre a imagem para apagar restos do fundo ou recuperar partes que faltam.', 'Pinta sobre la imagen para borrar restos del fondo o recuperar partes que faltan.', 'Peignez sur l’image pour effacer les restes de fond ou récupérer les parties manquantes.', 'Malen Sie über das Bild, um Hintergrundreste zu entfernen oder fehlende Teile zurückzuholen.', '画像をなぞって、残った背景を消したり、欠けた部分を戻したりできます。', 'Dipingi sull’immagine per cancellare i residui di sfondo o recuperare le parti mancanti.', 'Schilder over de afbeelding om achtergrondresten te wissen of ontbrekende delen terug te halen.'],
  erase: ['Erase', 'Apagar', 'Borrar', 'Effacer', 'Radieren', '消す', 'Cancella', 'Wissen'],
  restore: ['Restore', 'Restaurar', 'Restaurar', 'Restaurer', 'Wiederherstellen', '戻す', 'Ripristina', 'Herstellen'],
  size: ['Brush size', 'Tamanho do pincel', 'Tamaño del pincel', 'Taille du pinceau', 'Pinselgröße', 'ブラシサイズ', 'Dimensione pennello', 'Penseelgrootte'],
  undo: ['Undo', 'Desfazer', 'Deshacer', 'Annuler', 'Rückgängig', '元に戻す', 'Annulla', 'Ongedaan maken'],
  redo: ['Redo', 'Refazer', 'Rehacer', 'Rétablir', 'Wiederholen', 'やり直す', 'Ripeti', 'Opnieuw'],
  reset: ['Reset edits', 'Redefinir edições', 'Restablecer cambios', 'Réinitialiser', 'Zurücksetzen', '編集をリセット', 'Ripristina modifiche', 'Bewerkingen wissen'],
  apply: ['Apply', 'Aplicar', 'Aplicar', 'Appliquer', 'Übernehmen', '適用', 'Applica', 'Toepassen'],
  cancel: ['Cancel', 'Cancelar', 'Cancelar', 'Annuler les retouches', 'Abbrechen', 'キャンセル', 'Annulla modifiche', 'Annuleren'],
  zoomIn: ['Zoom in', 'Ampliar', 'Acercar', 'Zoom avant', 'Vergrößern', '拡大', 'Ingrandisci', 'Inzoomen'],
  zoomOut: ['Zoom out', 'Reduzir', 'Alejar', 'Zoom arrière', 'Verkleinern', '縮小', 'Riduci', 'Uitzoomen'],
  pan: ['Move', 'Mover', 'Mover', 'Déplacer', 'Verschieben', '移動', 'Sposta', 'Verplaatsen'],
  backdrop: ['Change preview backdrop', 'Mudar fundo da prévia', 'Cambiar fondo de la vista previa', 'Changer le fond de l’aperçu', 'Vorschauhintergrund wechseln', 'プレビューの背景を切り替え', 'Cambia sfondo dell’anteprima', 'Achtergrond van voorbeeld wijzigen'],
  canvas: ['Cutout editing canvas', 'Área de edição do recorte', 'Área de edición del recorte', 'Zone de retouche du détourage', 'Bearbeitungsfläche des Freistellers', '切り抜き編集エリア', 'Area di modifica dello scontorno', 'Bewerkingsvlak van de uitsnede'],
  failed: ['Could not open the editor for this image.', 'Não foi possível abrir o editor para esta imagem.', 'No se pudo abrir el editor para esta imagen.', 'Impossible d’ouvrir l’éditeur pour cette image.', 'Der Editor konnte für dieses Bild nicht geöffnet werden.', 'この画像のエディターを開けませんでした。', 'Impossibile aprire l’editor per questa immagine.', 'De editor kon voor deze afbeelding niet worden geopend.'],
});
