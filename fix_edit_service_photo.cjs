const fs = require("fs");
let file = fs.readFileSync("lib/features/profile/presentation/screens/create_service_screen.dart", "utf8");

const oldBlock = `    if (_isEditing) {
      store.update(
        widget.service!.copyWith(
          title: _titleController.text.trim(),
          price: price,
          category: _category,
          description: _descriptionController.text.trim(),
          deliverables: deliverables,
          coverName: _coverName,
          coverBytes: _coverBytes,
          packageName: _packageController.text.trim(),
          deliveryDays: _deliveryDays,
          revisions: _revisions,
        ),
      );
      Navigator.of(context).pop();
      return;
    }`;

const newBlock = `    if (_isEditing) {
      setState(() => _isSubmitting = true);
      try {
        final prefs = await SharedPreferences.getInstance();
        final token = prefs.getString('token');

        final baseDesc = _descriptionController.text.trim();
        final fullDescription = deliverables.isEmpty
            ? baseDesc
            : '$baseDesc\\n\\nYang termasuk dalam paket:\\n\${deliverables.map((e) => '• \$e').join('\\n')}';

        String? coverBase64;
        if (_coverBytes != null) {
          final ext = (_coverName ?? '').toLowerCase().endsWith('.png')
              ? 'png'
              : 'jpeg';
          coverBase64 = 'data:image/\$ext;base64,\${base64Encode(_coverBytes!)}';
        }

        final url = Uri.parse('\${ApiConfig.baseUrl}/services/\${widget.service!.id}');
        final response = await http.put(
          url,
          headers: {
            'Content-Type': 'application/json',
            if (token != null) 'Authorization': 'Bearer \$token',
          },
          body: jsonEncode({
            'category_id': _categoryMap[_category] ?? 1,
            'judul': _titleController.text.trim(),
            'deskripsi': fullDescription,
            'harga': price,
            'nama_paket': _packageController.text.trim(),
            'waktu_pengerjaan': _deliveryDays,
            'jumlah_revisi': _revisions,
            if (coverBase64 != null) 'banner_base64': coverBase64,
          }),
        );

        if (!mounted) return;

        if (response.statusCode == 200) {
          await store.syncFromBackend();
          if (!mounted) return;
          _showMessage('Perubahan jasa berhasil disimpan!');
          Navigator.of(context).pop();
        } else {
          final errorData = jsonDecode(response.body);
          _showMessage(errorData['message'] ?? 'Gagal memperbarui jasa.');
        }
      } catch (e) {
        if (mounted) {
          _showMessage('Terjadi kesalahan koneksi ke server: \$e');
        }
      } finally {
        if (mounted) setState(() => _isSubmitting = false);
      }
      return;
    }`;

if (!file.includes(oldBlock)) {
  console.error("Blok if (_isEditing) tidak ditemukan persis.");
  process.exit(1);
}

file = file.replace(oldBlock, newBlock);
fs.writeFileSync("lib/features/profile/presentation/screens/create_service_screen.dart", file, "utf8");
console.log("Edit service photo & data synced with backend!");
