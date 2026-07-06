import os
import tempfile
import logging
import urllib.parse
from flask import Flask, request, send_file, jsonify, after_this_request
from flask_cors import CORS
import yt_dlp
from yt_dlp.utils import DownloadError

# Configure logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

app = Flask(__name__)
# Enable CORS for all domains on all routes
CORS(app, resources={r"/*": {"origins": "*"}})

@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    response.headers.add('Access-Control-Expose-Headers', 'Content-Disposition,X-Title,X-Artist,X-Album,X-Cover')
    return response


def build_ydl_options(temp_dir, use_fallback=False):
    options = {
        'format': 'bestaudio/best',
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }, {
            'key': 'FFmpegMetadata',
            'add_metadata': True,
        }],
        'outtmpl': os.path.join(temp_dir, '%(title)s.%(ext)s'),
        'quiet': False,
        'verbose': True,
        'noplaylist': True,
        'retries': 3,
        'fragment_retries': 3,
        'socket_timeout': 20,
    }

    if use_fallback:
        options['extractor_args'] = {
            'youtube': {
                'player_client': ['android', 'web']
            }
        }

    return options


def get_thumbnail_url(info):
    thumbnail = info.get('thumbnail')
    if thumbnail:
        return thumbnail

    thumbnails = info.get('thumbnails') or []
    for item in reversed(thumbnails):
        if item.get('url'):
            return item['url']

    return ''

@app.route('/', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok', 'message': 'Music Downloader Server is running'}), 200

@app.route('/download', methods=['GET'])
def download_audio():
    url = request.args.get('url')
    if not url:
        return jsonify({'error': 'Missing URL parameter'}), 400

    logger.info(f"Received download request for URL: {url}")

    # Create a temporary directory that we will clean up manually after the request
    temp_dir = tempfile.mkdtemp()
    
    try:
        attempts = [
            build_ydl_options(temp_dir, use_fallback=False),
            build_ydl_options(temp_dir, use_fallback=True),
        ]

        last_error = None

        for attempt_index, ydl_opts in enumerate(attempts, start=1):
            try:
                logger.info(f"Starting yt-dlp download attempt {attempt_index}...")
                with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                    info = ydl.extract_info(url, download=True)
                    filename = ydl.prepare_filename(info)
                    base, _ = os.path.splitext(filename)
                    mp3_filename = base + ".mp3"

                    logger.info(f"Download complete. Checking for file: {mp3_filename}")

                    if not os.path.exists(mp3_filename):
                        raise FileNotFoundError('Converted file not found')

                    logger.info("Sending file to client")

                    @after_this_request
                    def remove_file(response):
                        try:
                            import shutil
                            shutil.rmtree(temp_dir)
                            logger.info(f"Cleaned up temp directory: {temp_dir}")
                        except Exception as cleanup_error:
                            logger.error(f"Error cleaning up temp directory: {cleanup_error}")
                        return response

                    response = send_file(
                        mp3_filename,
                        as_attachment=True,
                        download_name=os.path.basename(mp3_filename),
                        mimetype='audio/mpeg'
                    )

                    response.headers['X-Title'] = urllib.parse.quote(info.get('title', ''))
                    response.headers['X-Artist'] = urllib.parse.quote(info.get('uploader', ''))
                    response.headers['X-Album'] = urllib.parse.quote(info.get('album', '') or '')
                    response.headers['X-Cover'] = urllib.parse.quote(get_thumbnail_url(info))

                    return response

            except (DownloadError, FileNotFoundError, Exception) as download_error:
                last_error = download_error
                logger.warning(f"yt-dlp attempt {attempt_index} failed: {download_error}")

        error_message = str(last_error) if last_error else 'Unknown download error'
        if '403' in error_message or 'Forbidden' in error_message:
            error_message = 'YouTube blocked the download request. Try another video or update yt-dlp.'

        import shutil
        if os.path.exists(temp_dir):
            shutil.rmtree(temp_dir)

        return jsonify({'error': error_message}), 502

    except Exception as e:
        logger.error(f"Error during download: {str(e)}")
        import shutil
        if os.path.exists(temp_dir):
            shutil.rmtree(temp_dir)
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', '5001'))
    print(f"Starting Python Download Server on port {port}...")
    # Listen on all interfaces to avoid localhost/127.0.0.1 resolution issues
    app.run(host='0.0.0.0', port=port, debug=False)
